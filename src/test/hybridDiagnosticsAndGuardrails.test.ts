import { describe, it, expect } from 'vitest';
import {
  classifyDiagnosticFailure,
} from '../ai/diagnostics';
import { executePromptWithHybridRouting } from '../ai/modelFactory';
import { createInitialConsent } from '../privacy/consent';
import { DEFAULT_CONFIG } from '../firebase/remoteConfig';
import { renderReportedAttribute } from '../data/ruralDiagnosticsData';

describe('Structured Diagnostic Classifier (7 Failure Codes)', () => {
  it('classifies App Check failure distinctly from model readiness', () => {
    const res = classifyDiagnosticFailure(new Error('Firebase: AppCheck token invalid'));
    expect(res.code).toBe('APP_CHECK_FAILURE');
    expect(res.canFallbackToCloud).toBe(false);
    expect(res.canManualCompare).toBe(true);
  });

  it('classifies input exceeding local budget as INPUT_EXCEEDS_LOCAL_LIMIT', () => {
    const res = classifyDiagnosticFailure(new Error('INPUT_EXCEEDS_LOCAL_LIMIT'), {
      inputCharLength: 5200,
      maxLocalChars: 4000,
    });
    expect(res.code).toBe('INPUT_EXCEEDS_LOCAL_LIMIT');
    expect(res.details).toContain('5200 chars');
    expect(res.details).toContain('4000 chars');
    expect(res.canFallbackToCloud).toBe(true);
  });

  it('classifies malformed schema or quote mismatches as MALFORMED_OR_INVALID_OUTPUT', () => {
    const res = classifyDiagnosticFailure(new Error('ZodError: Invalid exactQuote'));
    expect(res.code).toBe('MALFORMED_OR_INVALID_OUTPUT');
    expect(res.headline).toContain('Model Output Validation Rejection');
  });

  it('classifies active downloading as DOWNLOAD_IN_PROGRESS with progress percentage', () => {
    const res = classifyDiagnosticFailure(new Error('DOWNLOAD_IN_PROGRESS'), {
      downloadProgress: 45,
    });
    expect(res.code).toBe('DOWNLOAD_IN_PROGRESS');
    expect(res.details).toContain('45%');
    expect(res.downloadProgress).toBe(45);
  });

  it('classifies missing prompt API or insecure context as UNSUPPORTED_BROWSER_OR_CONTEXT', () => {
    const res = classifyDiagnosticFailure(new Error('Not supported in this context'), {
      isSecureContext: false,
      promptApiPresent: false,
    });
    expect(res.code).toBe('UNSUPPORTED_BROWSER_OR_CONTEXT');
    expect(res.headline).toContain('Unsupported Browser Context');
  });

  it('classifies model unavailable as MODEL_NOT_PROVISIONED with Chrome flag instructions', () => {
    const res = classifyDiagnosticFailure(new Error('Local device model is not available.'), {
      isSecureContext: true,
      promptApiPresent: true,
      availability: 'no',
    });
    expect(res.code).toBe('MODEL_NOT_PROVISIONED');
    expect(res.actionableSteps.some((s) => s.includes('chrome://flags'))).toBe(true);
  });

  it('classifies runtime SDK adapter exceptions as SDK_INIT_FAILURE', () => {
    const res = classifyDiagnosticFailure(new Error('Internal initialization abort code 5'), {
      isSecureContext: true,
      promptApiPresent: true,
      availability: 'readily',
    });
    expect(res.code).toBe('SDK_INIT_FAILURE');
  });
});

describe('Local Input Guardrail & Memory Protection', () => {
  it('strictly blocks notes exceeding 4,000 characters from on-device dispatch under ONLY_ON_DEVICE', async () => {
    const oversizedNote = 'A'.repeat(4500);
    const consent = createInitialConsent();

    await expect(
      executePromptWithHybridRouting({
        prompt: 'Extract evidence',
        systemInstruction: 'System',
        executionMode: 'ONLY_ON_DEVICE',
        consentState: consent,
        payloadText: oversizedNote,
        localInputMaxChars: 4000,
      })
    ).rejects.toThrow(/\[INPUT_EXCEEDS_LOCAL_LIMIT\]/i);
  });

  it('blocks cloud fallback when consent is missing even if note is oversized', async () => {
    const oversizedNote = 'B'.repeat(5000);
    const unapprovedConsent = createInitialConsent();

    await expect(
      executePromptWithHybridRouting({
        prompt: 'Extract evidence',
        systemInstruction: 'System',
        executionMode: 'PREFER_ON_DEVICE',
        consentState: unapprovedConsent,
        payloadText: oversizedNote,
        localInputMaxChars: 4000,
      })
    ).rejects.toThrow(/Cloud inference consent is required/i);
  });
});

describe('Remote Config Safe Defaults & Contest Alignment', () => {
  it('provides safe non-blocking defaults with bounded local budget and false saved demos', () => {
    expect(DEFAULT_CONFIG.local_input_max_chars).toBe(4000);
    expect(DEFAULT_CONFIG.saved_demos_enabled).toBe(false);
    expect(DEFAULT_CONFIG.cloud_fallback_enabled).toBe(true);
    expect(DEFAULT_CONFIG.care_access_enabled).toBe(true);
    expect(DEFAULT_CONFIG.emergency_sim_enabled).toBe(true);
  });
});

describe('Rural Diagnostics "Not reported" Invariant', () => {
  it('renders undefined or null attributes strictly as "Not reported", NEVER "Not available"', () => {
    expect(renderReportedAttribute(undefined)).toBe('Not reported');
    expect(renderReportedAttribute(null)).toBe('Not reported');
    expect(renderReportedAttribute(undefined)).not.toContain('Not available');
    expect(renderReportedAttribute(true)).toBe('Reported Available');
    expect(renderReportedAttribute(false)).toBe('Reported Unavailable');
  });
});
