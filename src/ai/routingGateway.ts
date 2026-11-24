/**
 * OpinionBridge Hybrid AI Routing Gateway
 *
 * Implements the mandatory single routing gateway that enforces release policy
 * before assembling or dispatching any model inference request.
 *
 * Policy:
 * 1. Judge Demo (built-in synthetic case):
 *    - Uses PREFER_ON_DEVICE (local inference with automatic cloud fallback).
 *    - Allows ONLY bundled fixture content and enumerated actions.
 *    - If fixture is edited or replaced, it is immediately disqualified from cloud fallback.
 * 2. Private Workspace:
 *    - Strictly locked to ONLY_ON_DEVICE for notes, excerpts, questions, and transcripts.
 *    - Never transmits private data to cloud; no toggle, flag, or override permitted.
 *    - Offers manual evidence workflow on local model unavailability or errors.
 * 3. Provenance & Activity:
 *    - Reads response.inferenceSource from Firebase AI Logic.
 *    - Logs execution time and route to session-only Activity Tracker without logging content.
 */

import { InferenceSource } from './schemas';
import { executePromptWithHybridRouting, ExecutionMode } from './modelFactory';
import { ConsentState, CloudOperation } from '../privacy/consent';
import { SYNTHETIC_NOTE_A, SYNTHETIC_NOTE_B } from '../data/syntheticExamples';
import { recordActivity, DisplayRoute } from './activityTracker';

export type SessionType = 'judge_demo' | 'private_workspace' | 'precomputed_walkthrough';

export type EnumeratedDemoAction =
  | 'extract_note_a'
  | 'extract_note_b'
  | 'compare_statements'
  | 'explain_term'
  | 'grounded_question_draft';

export interface GatewayDispatchOptions {
  sessionType: SessionType;
  action: EnumeratedDemoAction | string;
  prompt: string;
  systemInstruction: string;
  noteText?: string;
  noteId?: 'A' | 'B';
  otherNoteText?: string;
  consentState?: ConsentState;
  localInputMaxChars?: number;
  mockResponseGenerator?: () => string;
}

export interface GatewayDispatchResult {
  text: string;
  inferenceSource: InferenceSource;
  modelIdentifier: string;
  actualRouteDisplay: DisplayRoute;
  elapsedMs: number;
}

/**
 * Normalizes text for robust whitespace-insensitive fixture comparison.
 */
function normalizeText(txt: string): string {
  return txt.replace(/\r\n/g, '\n').trim();
}

/**
 * Checks whether the provided text strictly matches the bundled synthetic fixture.
 */
export function isBundledSyntheticFixture(noteText?: string, noteId?: 'A' | 'B'): boolean {
  if (!noteText) return false;
  const normalized = normalizeText(noteText);
  if (noteId === 'A') {
    return normalized === normalizeText(SYNTHETIC_NOTE_A);
  }
  if (noteId === 'B') {
    return normalized === normalizeText(SYNTHETIC_NOTE_B);
  }
  return (
    normalized === normalizeText(SYNTHETIC_NOTE_A) ||
    normalized === normalizeText(SYNTHETIC_NOTE_B)
  );
}

/**
 * Maps an inferenceSource string to user-facing DisplayRoute per contest instructions.
 */
export function mapInferenceSourceToDisplay(
  source: InferenceSource,
  sdkInferenceSource?: string
): DisplayRoute {
  if (source === 'simulated_dev_mock' || source === 'precomputed') {
    return 'Precomputed sample — no live AI';
  }
  if (source === 'manual_offline') {
    return 'Manual';
  }
  if (source === 'on_device' || sdkInferenceSource === 'on_device') {
    return 'On-device';
  }
  if (source === 'cloud' || source === 'in_cloud' || sdkInferenceSource === 'in_cloud') {
    return 'Cloud';
  }
  if (source === 'route_unavailable') {
    return 'Route unavailable';
  }
  return 'Route unavailable';
}

/**
 * Single routing gateway applying strict policy before dispatching.
 */
export async function dispatchWithGateway(
  options: GatewayDispatchOptions
): Promise<GatewayDispatchResult> {
  const {
    sessionType,
    action,
    prompt,
    systemInstruction,
    noteText,
    noteId,
    consentState = { approvedMap: {} },
    localInputMaxChars = 4000,
    mockResponseGenerator,
  } = options;

  const startTime = Date.now();
  const opLabel = action.replace(/_/g, ' ').toUpperCase();

  // 1. PRECOMPUTED WALKTHROUGH
  if (sessionType === 'precomputed_walkthrough') {
    if (!mockResponseGenerator) {
      throw new Error('Precomputed walkthrough requires a deterministic fixture response generator.');
    }
    const text = mockResponseGenerator();
    const elapsedMs = Date.now() - startTime;
    recordActivity({
      operation: action as any,
      operationLabel: `Walkthrough: ${opLabel}`,
      status: 'success',
      actualRoute: 'Precomputed sample — no live AI',
      elapsedMs,
    });
    return {
      text,
      inferenceSource: 'precomputed',
      modelIdentifier: 'Precomputed Fixture (Offline Walkthrough)',
      actualRouteDisplay: 'Precomputed sample — no live AI',
      elapsedMs,
    };
  }

  // 2. PRIVATE WORKSPACE — STRICTLY ONLY_ON_DEVICE
  if (sessionType === 'private_workspace') {
    try {
      const result = await executePromptWithHybridRouting({
        prompt,
        systemInstruction,
        executionMode: 'ONLY_ON_DEVICE', // Non-overridable policy
        consentState,
        operation: (action as CloudOperation) || 'compare_statements',
        payloadText: prompt,
        task: action.includes('compare') ? 'comparison' : 'extraction',
        localInputMaxChars,
        mockResponseGenerator,
      });

      const elapsedMs = Date.now() - startTime;
      const displayRoute = mapInferenceSourceToDisplay(result.inferenceSource);

      recordActivity({
        operation: action as any,
        operationLabel: `Private: ${opLabel}`,
        status: 'success',
        actualRoute: displayRoute,
        elapsedMs,
      });

      return {
        ...result,
        actualRouteDisplay: displayRoute,
        elapsedMs,
      };
    } catch (err) {
      const elapsedMs = Date.now() - startTime;
      const errMsg = err instanceof Error ? err.message : String(err);

      recordActivity({
        operation: action as any,
        operationLabel: `Private: ${opLabel}`,
        status: 'failed',
        actualRoute: 'Manual',
        elapsedMs,
        failureCode: errMsg.slice(0, 40),
      });

      // Retain data locally and throw structured error so calling workflow offers manual evidence mode
      throw err;
    }
  }

  // 3. JUDGE DEMO — BUILT-IN SYNTHETIC CASE
  if (sessionType === 'judge_demo') {
    const isBundled = isBundledSyntheticFixture(noteText, noteId);

    // If fixture has been edited or replaced, it is no longer eligible for automatic fallback!
    const effectiveMode: ExecutionMode = isBundled
      ? 'PREFER_ON_DEVICE'
      : 'ONLY_ON_DEVICE';

    try {
      const result = await executePromptWithHybridRouting({
        prompt,
        systemInstruction,
        executionMode: effectiveMode,
        consentState: isBundled
          ? {
              approvedMap: {
                [`judge_demo_${action}`]: {
                  operation: (action as CloudOperation) || 'compare_statements',
                  payloadHash: 'bundled_synthetic_fixture',
                  previewExcerpt: 'bundled_synthetic_fixture',
                  grantedAt: Date.now(),
                },
              },
            }
          : consentState,
        operation: (action as CloudOperation) || 'compare_statements',
        payloadText: prompt,
        task: action.includes('compare') ? 'comparison' : 'extraction',
        localInputMaxChars,
        mockResponseGenerator,
      });

      const elapsedMs = Date.now() - startTime;
      const displayRoute = mapInferenceSourceToDisplay(result.inferenceSource);

      recordActivity({
        operation: action as any,
        operationLabel: `Demo: ${opLabel}`,
        status: 'success',
        actualRoute: displayRoute,
        elapsedMs,
      });

      return {
        ...result,
        actualRouteDisplay: displayRoute,
        elapsedMs,
      };
    } catch (err) {
      const elapsedMs = Date.now() - startTime;
      const errMsg = err instanceof Error ? err.message : String(err);

      recordActivity({
        operation: action as any,
        operationLabel: `Demo: ${opLabel}`,
        status: 'failed',
        actualRoute: isBundled ? 'Route unavailable' : 'Manual',
        elapsedMs,
        failureCode: errMsg.slice(0, 40),
      });

      throw err;
    }
  }

  throw new Error(`Unsupported sessionType: ${sessionType}`);
}
