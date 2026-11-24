import { getFirebaseAI, checkFirebaseConfig } from '../firebase/client';
import { getGenerativeModel, InferenceMode, GenerativeModel } from 'firebase/ai';
import { InferenceSource, SharedReadinessState, BrowserCapability } from './schemas';
import { ConsentState, CloudOperation, isOperationConsentValid } from '../privacy/consent';
import {
  logContentFreeDiagnostics,
  classifyDiagnosticFailure,
  StructuredDiagnosticResult,
  DiagnosticFailureCode,
} from './diagnostics';

export type ExecutionMode =
  | 'ONLY_ON_DEVICE'
  | 'PREFER_ON_DEVICE'
  | 'CLOUD_ONLY'
  | 'SIMULATED_DEV_MOCK';

export type ModelTask = 'extraction' | 'comparison';

export interface ModelExecutionResult {
  text: string;
  inferenceSource: InferenceSource;
  modelIdentifier: string;
}

// Window and globalThis typing for Chrome Built-in AI (Prompt API)
declare global {
  interface Window {
    LanguageModel?: PromptApiObject;
    ai?: {
      languageModel?: PromptApiObject;
      assistant?: unknown;
    };
  }
}

interface PromptSession {
  prompt: (text: string) => Promise<string>;
  destroy?: () => void;
}

interface PromptApiObject {
  availability?: (options?: unknown) => Promise<'readily' | 'after-download' | 'no'>;
  capabilities?: () => Promise<{
    available: 'readily' | 'after-download' | 'no';
    defaultTemperature?: number;
    maxTopK?: number;
    defaultTopK?: number;
  }>;
  create?: (options?: {
    systemPrompt?: string;
    initialPrompts?: Array<{ role: string; content: string }>;
    monitor?: (monitor: {
      addEventListener: (
        type: string,
        listener: (e: { loaded: number; total: number }) => void
      ) => void;
    }) => void;
  }) => Promise<PromptSession>;
}

// Shared readiness state for local device AI
let currentReadinessState: SharedReadinessState = 'not_checked';
let downloadProgress: number | null = null;
let readinessMessage: string = '';
let activeInitPromise: Promise<{ status: SharedReadinessState; message: string }> | null = null;
let lastDiagnostic: StructuredDiagnosticResult | null = null;

// Prepared model instances cached per task
const preparedModels = new Map<ModelTask, GenerativeModel>();

/**
 * Resolves the available Prompt API object across standard and experimental locations:
 * 1. globalThis.LanguageModel (latest W3C standard spec)
 * 2. window.LanguageModel
 * 3. window.ai.languageModel (earlier Chrome Canary drafts)
 */
export function getPromptApi(): { api: PromptApiObject | null; source: string } {
  if (typeof globalThis !== 'undefined') {
    const g = globalThis as unknown as { LanguageModel?: PromptApiObject };
    if (
      g.LanguageModel &&
      (typeof g.LanguageModel.availability === 'function' ||
        typeof g.LanguageModel.create === 'function')
    ) {
      return { api: g.LanguageModel, source: 'globalThis.LanguageModel' };
    }
  }

  if (typeof window !== 'undefined') {
    if (
      window.LanguageModel &&
      (typeof window.LanguageModel.availability === 'function' ||
        typeof window.LanguageModel.create === 'function')
    ) {
      return { api: window.LanguageModel, source: 'window.LanguageModel' };
    }
    if (
      window.ai?.languageModel &&
      (typeof window.ai.languageModel.availability === 'function' ||
        typeof window.ai.languageModel.create === 'function')
    ) {
      return { api: window.ai.languageModel, source: 'window.ai.languageModel' };
    }
  }

  return { api: null, source: 'none' };
}

/**
 * Capability check: Inspects browser environment and Prompt API without initiating model download.
 * Distinguishes browser capability from Firebase SDK initialization.
 */
export async function checkBrowserCapability(): Promise<BrowserCapability> {
  const hasWindow = typeof window !== 'undefined';
  const secureContext = hasWindow ? Boolean(window.isSecureContext) : false;
  const topLevel = hasWindow ? window.top === window : false;
  const { api: promptApi, source: promptApiSource } = getPromptApi();

  if (!promptApi) {
    logContentFreeDiagnostics('capability_check_unsupported', {
      promptApiPresent: false,
      promptApiSource: 'none',
      availability: 'unsupported',
    });
    return {
      checked: true,
      promptApiPresent: false,
      availability: 'unsupported',
      source: 'none',
      secureContext,
      topLevel,
    };
  }

  let availability: 'readily' | 'after-download' | 'no' | 'unsupported' = 'no';
  try {
    if (typeof promptApi.availability === 'function') {
      availability = await promptApi.availability();
    } else if (typeof promptApi.capabilities === 'function') {
      const caps = await promptApi.capabilities();
      availability = caps.available;
    }
  } catch (err) {
    logContentFreeDiagnostics('capability_check_error', {
      promptApiPresent: true,
      promptApiSource,
      error: err,
    });
    availability = 'no';
  }

  logContentFreeDiagnostics('capability_check_complete', {
    promptApiPresent: true,
    promptApiSource,
    availability,
  });

  return {
    checked: true,
    promptApiPresent: true,
    availability,
    source: promptApiSource,
    secureContext,
    topLevel,
  };
}

/**
 * Gets or creates a Firebase GenerativeModel instance for a specific task.
 * Caches instances so that initialization and configuration are reused across user interactions.
 */
export function getOrCreateModel(
  task: ModelTask,
  systemInstruction: string,
  mode: InferenceMode = InferenceMode.ONLY_ON_DEVICE
): GenerativeModel {
  const cached = preparedModels.get(task);
  if (cached) {
    return cached;
  }

  const ai = getFirebaseAI();
  if (!ai) {
    throw new Error('Firebase AI service could not be initialized.');
  }

  const model = getGenerativeModel(ai, {
    mode,
    onDeviceParams: {
      createOptions: {
        initialPrompts: [
          {
            role: 'system',
            content: [{ type: 'text', value: systemInstruction }],
          },
        ],
      },
    },
    inCloudParams: {
      model: 'gemini-2.0-flash',
      systemInstruction,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    },
  });

  preparedModels.set(task, model);
  return model;
}

/**
 * Single-flight controller: Initializes the device model following an explicit user click.
 * Tracks download progress, prevents duplicate preparation, and awaits setup for both
 * extraction and comparison tasks without spawning duplicate downloads.
 */
export async function initializeDeviceModel(
  onProgress?: (progress: number) => void
): Promise<{ status: SharedReadinessState; message: string; diagnostic?: StructuredDiagnosticResult }> {
  // Prevent duplicate concurrent preparation
  if (
    activeInitPromise &&
    (currentReadinessState === 'checking' || currentReadinessState === 'downloading')
  ) {
    const res = await activeInitPromise;
    return { ...res, diagnostic: lastDiagnostic || undefined };
  }

  activeInitPromise = (async () => {
    currentReadinessState = 'checking';
    downloadProgress = null;
    readinessMessage = '';

    logContentFreeDiagnostics('init_device_model_start', {
      availability: 'checking',
    });

    if (typeof window === 'undefined') {
      currentReadinessState = 'unavailable';
      lastDiagnostic = classifyDiagnosticFailure(new Error('Browser environment required.'));
      readinessMessage = lastDiagnostic.details;
      logContentFreeDiagnostics('init_device_model_non_browser', {
        availability: 'unavailable',
        failureCode: lastDiagnostic.code,
      });
      return { status: currentReadinessState, message: readinessMessage, diagnostic: lastDiagnostic };
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      currentReadinessState = 'unavailable';
      lastDiagnostic = classifyDiagnosticFailure(
        new Error('Browser is offline. Local model verification requires connectivity if model is not already downloaded.')
      );
      readinessMessage = lastDiagnostic.details;
      logContentFreeDiagnostics('init_device_model_offline', {
        availability: 'unavailable',
        failureCode: lastDiagnostic.code,
      });
      return { status: currentReadinessState, message: readinessMessage, diagnostic: lastDiagnostic };
    }

    try {
      const cap = await checkBrowserCapability();

      if (!cap.promptApiPresent || cap.availability === 'unsupported' || cap.availability === 'no') {
        currentReadinessState = 'unavailable';
        lastDiagnostic = classifyDiagnosticFailure(new Error('Prompt API not available'), {
          isSecureContext: cap.secureContext,
          topLevel: cap.topLevel,
          promptApiPresent: cap.promptApiPresent,
          availability: cap.availability,
        });
        readinessMessage = `${lastDiagnostic.headline}: ${lastDiagnostic.details}`;
        logContentFreeDiagnostics('init_device_model_unavailable', {
          promptApiPresent: cap.promptApiPresent,
          promptApiSource: cap.source,
          availability: cap.availability,
          failureCode: lastDiagnostic.code,
        });
        return { status: currentReadinessState, message: readinessMessage, diagnostic: lastDiagnostic };
      }

      if (cap.availability === 'after-download') {
        currentReadinessState = 'downloadable';
      }

      // Initialize both extraction and comparison models
      const extractionInstruction =
        'Extract key documented clinical statements with exact verbatim quotes.';
      const comparisonInstruction =
        'Compare confirmed clinical statements and identify relationships and neutral questions.';

      const extractionModel = getOrCreateModel(
        'extraction',
        extractionInstruction,
        InferenceMode.ONLY_ON_DEVICE
      );
      const comparisonModel = getOrCreateModel(
        'comparison',
        comparisonInstruction,
        InferenceMode.ONLY_ON_DEVICE
      );

      currentReadinessState = 'downloading';
      downloadProgress = 0;
      logContentFreeDiagnostics('init_device_model_downloading');

      // Call initializeDeviceModel() on the Firebase GenerativeModel instances
      await extractionModel.initializeDeviceModel((percent: number) => {
        const normalized = percent <= 1 ? Math.round(percent * 100) : Math.round(percent);
        downloadProgress = normalized;
        if (onProgress) onProgress(normalized);
      });

      await comparisonModel.initializeDeviceModel();

      currentReadinessState = 'ready';
      downloadProgress = 100;
      readinessMessage = 'On-Device Gemini Nano is ready for local inference.';
      lastDiagnostic = null;

      logContentFreeDiagnostics('init_device_model_ready', {
        availability: 'ready',
      });

      return { status: currentReadinessState, message: readinessMessage };
    } catch (err) {
      currentReadinessState = 'initialization_failed';
      lastDiagnostic = classifyDiagnosticFailure(err);
      readinessMessage = `${lastDiagnostic.headline}: ${lastDiagnostic.details}`;

      logContentFreeDiagnostics('init_device_model_failed', {
        error: err,
        availability: 'initialization_failed',
        failureCode: lastDiagnostic.code,
      });

      return {
        status: currentReadinessState,
        message: readinessMessage,
        diagnostic: lastDiagnostic,
      };
    } finally {
      activeInitPromise = null;
    }
  })();

  return activeInitPromise;
}

export function getLocalAIStatus(): {
  status: SharedReadinessState;
  progress: number | null;
  errorMessage: string;
  diagnostic: StructuredDiagnosticResult | null;
} {
  return {
    status: currentReadinessState,
    progress: downloadProgress,
    errorMessage: readinessMessage,
    diagnostic: lastDiagnostic,
  };
}

export function getLastDiagnostic(): StructuredDiagnosticResult | null {
  return lastDiagnostic;
}

/**
 * Fallback direct Prompt API invocation if SDK adapter is not yet hooked.
 */
async function executeDirectPromptApi(
  prompt: string,
  systemInstruction: string
): Promise<string> {
  const { api: promptApi } = getPromptApi();
  if (!promptApi || typeof promptApi.create !== 'function') {
    throw new Error('Local device model is not available.');
  }

  const session = await promptApi.create({
    systemPrompt: systemInstruction,
    initialPrompts: [{ role: 'system', content: systemInstruction }],
  });

  try {
    const response = await session.prompt(prompt);
    return response;
  } finally {
    if (session.destroy) {
      session.destroy();
    }
  }
}

/**
 * Executes prompt on Firebase AI Logic cloud model (Gemini 2.0 Flash).
 */
async function executeOnCloud(
  prompt: string,
  systemInstruction: string
): Promise<{ text: string; inferenceSource: InferenceSource }> {
  const config = checkFirebaseConfig();
  if (!config.isConfigured) {
    throw new Error(
      `Firebase configuration incomplete in .env. Missing keys: ${config.missingKeys.join(', ')}. Cloud inference cannot be reached.`
    );
  }

  const ai = getFirebaseAI();
  if (!ai) {
    throw new Error('Firebase AI service failed to initialize.');
  }

  const model = getGenerativeModel(ai, {
    model: 'gemini-2.0-flash',
    systemInstruction,
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.1,
    },
  });

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const rawSource = (result.response as { inferenceSource?: string })?.inferenceSource;
  const inferenceSource: InferenceSource = rawSource === 'in_cloud' || rawSource === 'cloud' ? 'cloud' : rawSource ? (rawSource as InferenceSource) : 'cloud';

  return { text, inferenceSource };
}

/**
 * Unified model execution router supporting ONLY_ON_DEVICE, PREFER_ON_DEVICE,
 * CLOUD_ONLY, and SIMULATED_DEV_MOCK.
 * Enforces operation-bound cloud consent and never transmits text to cloud under ONLY_ON_DEVICE.
 * Enforces localInputMaxChars guardrail to prevent on-device memory exhaust.
 */
export async function executePromptWithHybridRouting(options: {
  prompt: string;
  systemInstruction: string;
  executionMode: ExecutionMode;
  consentState: ConsentState;
  operation?: CloudOperation;
  payloadText?: string;
  task?: ModelTask;
  localInputMaxChars?: number;
  mockResponseGenerator?: () => string;
}): Promise<ModelExecutionResult> {
  const {
    prompt,
    systemInstruction,
    executionMode,
    consentState,
    operation = 'compare_statements',
    payloadText = options.prompt,
    task = 'extraction',
    localInputMaxChars = 4000,
    mockResponseGenerator,
  } = options;

  logContentFreeDiagnostics('dispatch_start', {
    availability: executionMode,
  });

  // 1. Simulated Dev Mock Mode
  if (executionMode === 'SIMULATED_DEV_MOCK') {
    if (!mockResponseGenerator) {
      throw new Error('No mock response generator supplied for simulated dev mode.');
    }
    const mockOutput = mockResponseGenerator();
    return {
      text: mockOutput,
      inferenceSource: 'simulated_dev_mock',
      modelIdentifier: 'Simulated Development Provider (Local Test Fixture)',
    };
  }

  // 2. Default: ONLY_ON_DEVICE
  if (executionMode === 'ONLY_ON_DEVICE') {
    // Guardrail: local input character limit
    if (payloadText && payloadText.length > localInputMaxChars) {
      const diag = classifyDiagnosticFailure(new Error('INPUT_EXCEEDS_LOCAL_LIMIT'), {
        inputCharLength: payloadText.length,
        maxLocalChars: localInputMaxChars,
      });
      lastDiagnostic = diag;
      logContentFreeDiagnostics('dispatch_input_limit_exceeded', {
        failureCode: 'INPUT_EXCEEDS_LOCAL_LIMIT',
      });
      throw new Error(
        `[INPUT_EXCEEDS_LOCAL_LIMIT] ${diag.details} Because execution mode is strictly ONLY_ON_DEVICE, sensitive clinical notes were not transmitted to cloud. To allow cloud fallback for this specific payload, enable explicit cloud permission.`
      );
    }

    try {
      const model = preparedModels.get(task);
      let outputText = '';
      let detectedSource: InferenceSource = 'on_device';

      if (model && currentReadinessState === 'ready') {
        const result = await model.generateContent(prompt);
        outputText = result.response.text();
        const rawSource = (result.response as { inferenceSource?: string })?.inferenceSource;
        if (rawSource) {
          detectedSource = rawSource === 'on_device' ? 'on_device' : (rawSource as InferenceSource);
        }
      } else {
        // Direct browser Prompt API execution if session exists
        outputText = await executeDirectPromptApi(prompt, systemInstruction);
        detectedSource = 'on_device';
      }

      return {
        text: outputText,
        inferenceSource: detectedSource,
        modelIdentifier: 'On-Device Gemini Nano',
      };
    } catch (localErr) {
      const cap = await checkBrowserCapability().catch(() => null);
      const diag = classifyDiagnosticFailure(localErr, {
        isSecureContext: cap?.secureContext,
        topLevel: cap?.topLevel,
        promptApiPresent: cap?.promptApiPresent,
        availability: cap?.availability,
        inputCharLength: payloadText?.length,
        maxLocalChars: localInputMaxChars,
      });
      lastDiagnostic = diag;

      logContentFreeDiagnostics('dispatch_local_failed', {
        error: localErr,
        failureCode: diag.code,
      });

      throw new Error(
        `[${diag.code}] ${diag.headline}: ${diag.details} Because execution mode is strictly ONLY_ON_DEVICE, sensitive clinical notes were not transmitted to cloud. To allow cloud fallback for this specific payload, enable explicit cloud permission.`
      );
    }
  }

  // 3. PREFER_ON_DEVICE (Hybrid Fallback)
  if (executionMode === 'PREFER_ON_DEVICE') {
    const hasValidConsent = await isOperationConsentValid(
      consentState,
      operation,
      payloadText
    );
    if (!hasValidConsent) {
      throw new Error(
        `Cloud inference consent is required for PREFER_ON_DEVICE mode, but valid approval for this specific operation (${operation}) was not found.`
      );
    }

    // If input exceeds local limit, bypass local nano and route directly to consented cloud
    const exceedsLocal = payloadText && payloadText.length > localInputMaxChars;

    if (!exceedsLocal) {
      try {
        const model = preparedModels.get(task);
        let outputText = '';
        let detectedSource: InferenceSource = 'on_device';
        if (model && currentReadinessState === 'ready') {
          const result = await model.generateContent(prompt);
          outputText = result.response.text();
          const rawSource = (result.response as { inferenceSource?: string })?.inferenceSource;
          if (rawSource) {
            detectedSource = rawSource === 'on_device' ? 'on_device' : (rawSource as InferenceSource);
          }
        } else {
          outputText = await executeDirectPromptApi(prompt, systemInstruction);
          detectedSource = 'on_device';
        }
        return {
          text: outputText,
          inferenceSource: detectedSource,
          modelIdentifier: 'On-Device Gemini Nano',
        };
      } catch (localErr) {
        logContentFreeDiagnostics('dispatch_hybrid_local_fallback_to_cloud', {
          error: localErr,
        });
      }
    } else {
      logContentFreeDiagnostics('dispatch_hybrid_oversized_direct_to_consented_cloud', {
        failureCode: 'INPUT_EXCEEDS_LOCAL_LIMIT',
      });
    }

    // Local device failed or unavailable or oversized -> Fallback to Cloud Firebase AI Logic
    const cloudRes = await executeOnCloud(prompt, systemInstruction);
    return {
      text: cloudRes.text,
      inferenceSource: cloudRes.inferenceSource,
      modelIdentifier: 'Cloud Firebase AI Logic (gemini-2.0-flash)',
    };
  }

  // 4. CLOUD_ONLY
  if (executionMode === 'CLOUD_ONLY') {
    const hasValidConsent = await isOperationConsentValid(
      consentState,
      operation,
      payloadText
    );
    if (!hasValidConsent) {
      throw new Error(
        `Explicit user permission for this exact note payload (${operation}) is required before cloud inference.`
      );
    }

    const cloudRes = await executeOnCloud(prompt, systemInstruction);
    return {
      text: cloudRes.text,
      inferenceSource: cloudRes.inferenceSource,
      modelIdentifier: 'Cloud Firebase AI Logic (gemini-2.0-flash)',
    };
  }

  throw new Error(`Unsupported execution mode: ${executionMode}`);
}
export { type DiagnosticFailureCode, type StructuredDiagnosticResult };
