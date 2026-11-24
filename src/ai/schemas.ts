import { z } from 'zod';

export type NoteId = 'A' | 'B';

export type ReviewStatus = 'pending' | 'confirmed' | 'rejected';

export const RelationshipEnum = z.enum([
  'consistent_across_notes',
  'change_over_time',
  'explicit_difference',
  'documented_in_one_note_only',
  'insufficient_reviewed_evidence',
  // Backwards-compatible aliases
  'appears_consistent',
  'mentioned_in_one_note',
  'insufficient_context',
]);

export type ComparisonRelationship = z.infer<typeof RelationshipEnum>;

export interface Statement {
  id: string; // Assigned by application, e.g. stmt-A-1
  noteId: NoteId;
  topic: string;
  exactQuote: string;
  dateText?: string;
  certaintyText?: string;
  reviewStatus: ReviewStatus;
  patientCorrection?: string;
  clinicalConcept?: string; // Concept key, e.g. 'heart_rate', 'edema', 'medication'
  isMetadata?: boolean; // Clinician names, credentials, dates, or headers
}

export interface Comparison {
  id: string; // Assigned by application, e.g. comp-1
  topic: string;
  relation: ComparisonRelationship;
  statementIds: string[]; // references confirmed statement IDs
  plainLanguageSummary: string;
  clinicianQuestion: string;
  caveat: string;
  clinicalConcept?: string;
  flaggedForReview?: boolean;
  reviewFlagReason?: string;
  userRejected?: boolean;
}

// Aligns with Firebase AI Logic InferenceSource: 'on_device' | 'in_cloud', plus contest-specified display provenance
export type InferenceSource =
  | 'on_device'
  | 'in_cloud'
  | 'cloud'
  | 'route_unavailable'
  | 'manual_offline'
  | 'precomputed'
  | 'simulated_dev_mock';

/**
 * Shared readiness states for Chrome Built-in AI / Firebase on-device inference:
 * not_checked -> checking -> downloadable -> downloading -> ready -> unavailable / initialization_failed
 */
export type SharedReadinessState =
  | 'not_checked'
  | 'checking'
  | 'downloadable'
  | 'download_required'
  | 'downloading'
  | 'ready'
  | 'unavailable'
  | 'initialization_failed';

// LocalAIStatus alias matching SharedReadinessState
export type LocalAIStatus = SharedReadinessState;

export interface BrowserCapability {
  checked: boolean;
  promptApiPresent: boolean;
  availability: 'readily' | 'after-download' | 'no' | 'unsupported';
  source: string;
  secureContext: boolean;
  topLevel: boolean;
}

// Zod schema for single raw extraction from model output
export const RawExtractionItemSchema = z.object({
  topic: z.string().min(1, 'Topic cannot be empty'),
  exactQuote: z.string().min(1, 'Quote cannot be empty'),
  dateText: z.string().optional().default(''),
  certaintyText: z.string().optional().default(''),
  clinicalConcept: z.string().optional().default(''),
});

export const RawExtractionListSchema = z.array(RawExtractionItemSchema);

export type RawExtractionItem = z.infer<typeof RawExtractionItemSchema>;

// Zod schema for single raw comparison from model output
export const RawComparisonItemSchema = z.object({
  topic: z.string().min(1, 'Topic cannot be empty'),
  relation: RelationshipEnum,
  statementIds: z.array(z.string()).min(1, 'At least one statement ID must be cited'),
  plainLanguageSummary: z.string().min(1, 'Summary cannot be empty'),
  clinicianQuestion: z.string().min(1, 'Question cannot be empty'),
  caveat: z.string().min(1, 'Caveat cannot be empty'),
});

export const RawComparisonListSchema = z.array(RawComparisonItemSchema);

export type RawComparisonItem = z.infer<typeof RawComparisonItemSchema>;

export interface ExtractionResult {
  statements: Statement[];
  inferenceSource: InferenceSource;
  rawResponseText?: string;
  warnings?: string[];
}

export interface ComparisonResult {
  comparisons: Comparison[];
  inferenceSource: InferenceSource;
  rawResponseText?: string;
  warnings?: string[];
}
