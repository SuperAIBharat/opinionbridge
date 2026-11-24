/**
 * Content-Free, Development-Only Diagnostics Module and Structured Diagnostic Classifier.
 *
 * Strict Privacy Invariant:
 * Never logs notes, prompts, responses, or tokens under any circumstance.
 * Only logs environment parameters, readiness stages, and sanitized error names.
 */

export type DiagnosticFailureCode =
  | 'UNSUPPORTED_BROWSER_OR_CONTEXT'
  | 'MODEL_NOT_PROVISIONED'
  | 'DOWNLOAD_IN_PROGRESS'
  | 'SDK_INIT_FAILURE'
  | 'INPUT_EXCEEDS_LOCAL_LIMIT'
  | 'APP_CHECK_FAILURE'
  | 'MALFORMED_OR_INVALID_OUTPUT';

export interface StructuredDiagnosticResult {
  code: DiagnosticFailureCode;
  headline: string;
  details: string;
  actionableSteps: string[];
  canFallbackToCloud: boolean;
  canManualCompare: boolean;
  canRetryLocal: boolean;
  downloadProgress?: number | null;
}

export interface DiagnosticContext {
  isSecureContext?: boolean;
  topLevel?: boolean;
  promptApiPresent?: boolean;
  availability?: string;
  inputCharLength?: number;
  maxLocalChars?: number;
  downloadProgress?: number | null;
  appCheckFailed?: boolean;
}

export interface ContentFreeDiagnostics {
  origin: string;
  secureContext: boolean;
  topLevel: boolean;
  promptApiPresent: boolean;
  promptApiSource: string;
  initializationStage: string;
  availability?: string;
  failureCode?: DiagnosticFailureCode;
  sanitizedError?: {
    name: string;
    code?: string;
  };
}

/**
 * Classifies an on-device, hybrid, or inference error into one of the 7 distinct
 * structured diagnostic failure codes with specific, actionable instructions.
 */
export function classifyDiagnosticFailure(
  error: unknown,
  context?: DiagnosticContext
): StructuredDiagnosticResult {
  const errMessage = error instanceof Error ? error.message : String(error || '');

  // 1. APP_CHECK_FAILURE: App Check token rejection or verification failure
  if (
    context?.appCheckFailed ||
    errMessage.includes('AppCheck') ||
    errMessage.includes('app-check') ||
    errMessage.includes('PERMISSION_DENIED') ||
    errMessage.includes('app check')
  ) {
    return {
      code: 'APP_CHECK_FAILURE',
      headline: 'Firebase App Check Verification Notice',
      details:
        'Firebase App Check could not verify this request. App Check protects cloud services independently of Gemini Nano readiness.',
      actionableSteps: [
        'For local testing, configure a valid debug token in .env.local (VITE_APPCHECK_DEBUG_TOKEN).',
        'In production, verify that ReCaptcha Enterprise is configured and authorized in Firebase Console.',
        'Local on-device inference and manual review remain available even if App Check fails.',
      ],
      canFallbackToCloud: false,
      canManualCompare: true,
      canRetryLocal: true,
    };
  }

  // 2. INPUT_EXCEEDS_LOCAL_LIMIT: Input exceeds local tested guardrail
  if (
    errMessage.includes('INPUT_EXCEEDS_LOCAL_LIMIT') ||
    (context?.inputCharLength && context?.maxLocalChars && context.inputCharLength > context.maxLocalChars)
  ) {
    const chars = context?.inputCharLength ?? 'Exceeded';
    const limit = context?.maxLocalChars ?? 4000;
    return {
      code: 'INPUT_EXCEEDS_LOCAL_LIMIT',
      headline: 'Input Exceeds Local On-Device Budget',
      details: `The submitted consultation note length (${chars} chars) exceeds the tested local device limit (${limit} chars). Oversized inputs are blocked from local execution to prevent browser instability.`,
      actionableSteps: [
        'Option A: Edit or trim the note to focus on relevant clinical sections (Assessment, Plan, Medications).',
        'Option B: Enable explicit, payload-specific cloud consent to process via Firebase AI Logic cloud fallback.',
        'Option C: Proceed with manual review mode without AI inference.',
      ],
      canFallbackToCloud: true,
      canManualCompare: true,
      canRetryLocal: false,
    };
  }

  // 3. MALFORMED_OR_INVALID_OUTPUT: Schema or quote verification failure
  if (
    errMessage.includes('MALFORMED_OR_INVALID_OUTPUT') ||
    errMessage.includes('ZodError') ||
    errMessage.includes('exactQuote') ||
    errMessage.includes('provenance') ||
    errMessage.includes('JSON')
  ) {
    return {
      code: 'MALFORMED_OR_INVALID_OUTPUT',
      headline: 'Model Output Validation Rejection',
      details:
        'The model response failed automated deterministic validation: either the JSON structure was malformed, or extracted quotations did not match the original text verbatim.',
      actionableSteps: [
        'The invalid output was suppressed to maintain evidence integrity.',
        'You can retry extraction or proceed with manual quotation selection.',
        'Sensitive data was not escalated or altered.',
      ],
      canFallbackToCloud: true,
      canManualCompare: true,
      canRetryLocal: true,
    };
  }

  // 4. DOWNLOAD_IN_PROGRESS: Model is actively downloading
  if (
    errMessage.includes('DOWNLOAD_IN_PROGRESS') ||
    (context?.downloadProgress !== undefined && context.downloadProgress !== null && context.downloadProgress < 100)
  ) {
    return {
      code: 'DOWNLOAD_IN_PROGRESS',
      headline: 'On-Device Model Download In Progress',
      details: `Gemini Nano is actively downloading to your browser storage (${context?.downloadProgress ?? 0}% completed). Please wait for the download to finish.`,
      actionableSteps: [
        'Keep this tab open while Chrome completes the on-device download.',
        'Check chrome://components to inspect "Optimization Guide On Device Model" progress.',
        'You may also continue in manual review mode while the model downloads.',
      ],
      canFallbackToCloud: true,
      canManualCompare: true,
      canRetryLocal: false,
      downloadProgress: context?.downloadProgress,
    };
  }

  // 5. UNSUPPORTED_BROWSER_OR_CONTEXT: Non-Chrome, insecure context, or missing Prompt API
  const hasWindow = typeof window !== 'undefined';
  const isSecure = context?.isSecureContext ?? (hasWindow ? Boolean(window.isSecureContext) : false);
  const promptPresent = context?.promptApiPresent ?? false;

  if (!hasWindow || !isSecure || !promptPresent || errMessage.includes('not supported') || errMessage.includes('insecure')) {
    return {
      code: 'UNSUPPORTED_BROWSER_OR_CONTEXT',
      headline: 'Unsupported Browser Context for On-Device AI',
      details: !isSecure
        ? 'Prompt API requires a secure context (HTTPS or localhost). Current window is insecure.'
        : 'Chrome Built-in AI (Prompt API) is not supported in this browser. Supported Chrome Desktop (version 128+) is required.',
      actionableSteps: [
        'Use Google Chrome (version 128+) on Windows or macOS.',
        'Ensure the application is served over HTTPS or localhost.',
        'If local Gemini Nano is not available, you may use Manual Review or approve Cloud Fallback.',
      ],
      canFallbackToCloud: true,
      canManualCompare: true,
      canRetryLocal: true,
    };
  }

  // 6. MODEL_NOT_PROVISIONED: Chrome flag disabled or system requirements unmet
  if (
    context?.availability === 'no' ||
    context?.availability === 'unsupported' ||
    errMessage.includes('not available') ||
    errMessage.includes('not provisioned')
  ) {
    return {
      code: 'MODEL_NOT_PROVISIONED',
      headline: 'Gemini Nano Not Provisioned in Chrome',
      details:
        'The Prompt API exists in this browser, but Gemini Nano is not currently provisioned or downloaded. Chrome flags or system disk space requirements may be unmet.',
      actionableSteps: [
        'Open chrome://flags in a new tab.',
        'Set #prompt-api-for-gemini-nano to "Enabled".',
        'Set #optimization-guide-on-device-model to "Enabled BypassPerfRequirement".',
        'Relaunch Chrome and check chrome://components for "Optimization Guide On Device Model". Ensure >= 22 GB free disk space.',
      ],
      canFallbackToCloud: true,
      canManualCompare: true,
      canRetryLocal: true,
    };
  }

  // 7. SDK_INIT_FAILURE: Runtime failure initializing Firebase SDK adapter or model
  return {
    code: 'SDK_INIT_FAILURE',
    headline: 'On-Device SDK Initialization Failure',
    details: errMessage || 'The Firebase AI Logic local model adapter encountered an unexpected runtime failure during initialization.',
    actionableSteps: [
      'Click "Retry Local AI" to attempt re-initialization.',
      'Check browser DevTools console for content-free error diagnostics.',
      'Use Manual Review or grant explicit Cloud Consent for this payload.',
    ],
    canFallbackToCloud: true,
    canManualCompare: true,
    canRetryLocal: true,
  };
}

export function logContentFreeDiagnostics(
  stage: string,
  extra?: {
    promptApiPresent?: boolean;
    promptApiSource?: string;
    availability?: string;
    failureCode?: DiagnosticFailureCode;
    error?: unknown;
  }
): ContentFreeDiagnostics {
  const isDev = import.meta.env.DEV;

  const hasWindow = typeof window !== 'undefined';
  const origin = hasWindow && typeof location !== 'undefined' ? location.origin : 'non-browser';
  const secureContext = hasWindow ? Boolean(window.isSecureContext) : false;
  const topLevel = hasWindow ? window.top === window : false;

  let sanitizedError: { name: string; code?: string } | undefined;
  if (extra?.error) {
    if (extra.error instanceof Error) {
      sanitizedError = {
        name: extra.error.name || 'Error',
        code: (extra.error as { code?: string }).code,
      };
    } else {
      sanitizedError = { name: 'UnknownError' };
    }
  }

  const diagnostics: ContentFreeDiagnostics = {
    origin,
    secureContext,
    topLevel,
    promptApiPresent: extra?.promptApiPresent ?? false,
    promptApiSource: extra?.promptApiSource ?? 'none',
    initializationStage: stage,
    availability: extra?.availability,
    failureCode: extra?.failureCode,
    sanitizedError,
  };

  if (isDev && typeof console !== 'undefined' && console.log) {
    console.log('[OpinionBridge Diagnostics - Content-Free]', diagnostics);
  }

  return diagnostics;
}
