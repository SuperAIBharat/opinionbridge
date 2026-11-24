/**
 * OpinionBridge Operation-Bound Cloud Consent & Privacy Management
 *
 * Strict Privacy Guarantees:
 * - Default execution mode is ONLY_ON_DEVICE.
 * - Cloud consent is bound strictly to (operation, payloadHash) at the point of dispatch.
 * - Authorizing Note A extraction ('extract_note_a') does NOT authorize Note B extraction ('extract_note_b').
 * - Edits to notes or confirmed statements change the payloadHash and immediately invalidate approval.
 * - Clinical notes remain strictly in memory; no localStorage, sessionStorage, or URL query parameters.
 */

export type CloudOperation =
  | 'extract_note_a'
  | 'extract_note_b'
  | 'compare_statements'
  | 'jarvis_evidence_query';

export interface ApprovedConsentRecord {
  operation: CloudOperation;
  payloadHash: string;
  previewExcerpt: string;
  grantedAt: number;
}

export interface ConsentState {
  approvedMap: Record<string, ApprovedConsentRecord>;
}

export function createInitialConsent(): ConsentState {
  return {
    approvedMap: {},
  };
}

/**
 * Computes a deterministic SHA-256 hash of a payload string.
 * Falls back to deterministic numeric hash if subtle crypto is unavailable.
 */
export async function computePayloadHash(content: string): Promise<string> {
  const normalized = content.trim();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(normalized);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Deterministic fallback for non-secure / test environments
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    const char = normalized.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `h-${Math.abs(hash)}`;
}

export function getConsentKey(operation: CloudOperation, payloadHash: string): string {
  return `${operation}:${payloadHash}`;
}

export function createPayloadExcerpt(text: string, maxLength = 200): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength)}... [${trimmed.length} chars total]`;
}

/**
 * Validates whether explicit user permission was granted for this exact (operation, payloadHash).
 */
export async function isOperationConsentValid(
  consent: ConsentState,
  operation: CloudOperation,
  payloadText: string
): Promise<boolean> {
  if (!consent || !consent.approvedMap) return false;
  const hash = await computePayloadHash(payloadText);
  const key = getConsentKey(operation, hash);
  return Boolean(consent.approvedMap[key]);
}

/**
 * Grants explicit cloud consent for a specific (operation, payloadHash).
 */
export async function grantOperationConsent(
  consent: ConsentState,
  operation: CloudOperation,
  payloadText: string
): Promise<{ nextState: ConsentState; key: string }> {
  const hash = await computePayloadHash(payloadText);
  const key = getConsentKey(operation, hash);
  const record: ApprovedConsentRecord = {
    operation,
    payloadHash: hash,
    previewExcerpt: createPayloadExcerpt(payloadText),
    grantedAt: Date.now(),
  };

  const nextState: ConsentState = {
    approvedMap: {
      ...consent.approvedMap,
      [key]: record,
    },
  };

  return { nextState, key };
}

/**
 * Revokes cloud consent for a specific operation or specific payload.
 */
export async function revokeOperationConsent(
  consent: ConsentState,
  operation: CloudOperation,
  payloadText?: string
): Promise<ConsentState> {
  const updatedMap = { ...consent.approvedMap };

  if (payloadText) {
    const hash = await computePayloadHash(payloadText);
    const key = getConsentKey(operation, hash);
    delete updatedMap[key];
  } else {
    // Revoke all approvals for this operation
    for (const key of Object.keys(updatedMap)) {
      if (updatedMap[key].operation === operation) {
        delete updatedMap[key];
      }
    }
  }

  return { approvedMap: updatedMap };
}

/**
 * Checks if ANY active cloud consent is granted across all operations.
 */
export function hasAnyCloudConsent(consent: ConsentState): boolean {
  return Object.keys(consent.approvedMap).length > 0;
}

/**
 * Backwards compatibility helper for combined fingerprint.
 */
export async function computePayloadFingerprint(
  noteA: string,
  noteB: string
): Promise<string> {
  return computePayloadHash(`A:${noteA.trim()}|B:${noteB.trim()}`);
}

export async function isCloudConsentValid(
  consent: ConsentState,
  noteA: string,
  noteB: string
): Promise<boolean> {
  const combined = `A:${noteA.trim()}|B:${noteB.trim()}`;
  const hash = await computePayloadHash(combined);
  const key = getConsentKey('compare_statements', hash);
  return Boolean(consent.approvedMap[key]);
}
