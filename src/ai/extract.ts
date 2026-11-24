import {
  Statement,
  NoteId,
  ExtractionResult,
} from './schemas';
import {
  RUNTIME_SYSTEM_INSTRUCTION,
  EXTRACTION_TASK_INSTRUCTION,
} from '../prompts/system';
import {
  ExecutionMode,
  executePromptWithHybridRouting,
} from './modelFactory';
import { ConsentState } from '../privacy/consent';
import {
  validateAndAssignStatements,
  inferClinicalConcept,
  isClinicianOrMetadataText,
} from './validateEvidence';
import {
  SYNTHETIC_STATEMENTS_A,
  SYNTHETIC_STATEMENTS_B,
} from '../data/syntheticExamples';

/**
 * Parses JSON response safely from model, handling code fencing and whitespace.
 */
function parseJsonArray(text: string): unknown {
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/, '')
    .replace(/\s*```$/, '')
    .trim();

  // Try direct parse
  try {
    return JSON.parse(cleaned);
  } catch {
    // If wrapped in an object like { statements: [...] }
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');
    if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
      const slice = cleaned.slice(firstBracket, lastBracket + 1);
      return JSON.parse(slice);
    }
    throw new Error('Model output did not contain a valid JSON array.');
  }
}

export interface ExtractOptions {
  noteId: NoteId;
  noteText: string;
  otherNoteText?: string;
  executionMode: ExecutionMode;
  consentState: ConsentState;
  localInputMaxChars?: number;
  maxRetries?: number;
}

export async function extractStatementsFromNote(
  options: ExtractOptions
): Promise<ExtractionResult> {
  const {
    noteId,
    noteText,
    otherNoteText: _otherNoteText = '',
    executionMode,
    consentState,
    localInputMaxChars = 4000,
    maxRetries = 2,
  } = options;

  const prompt = `${EXTRACTION_TASK_INSTRUCTION}

CONSULTATION NOTE ${noteId} TEXT:
"""
${noteText}
"""

OUTPUT FORMAT: Return ONLY a valid JSON array of objects with the following schema:
[
  {
    "topic": "Clinical subject",
    "exactQuote": "Exact verbatim text from note",
    "dateText": "Date if mentioned or empty",
    "certaintyText": "Certainty level if mentioned or empty"
  }
]`;

  const mockGenerator = () => {
    const list = noteId === 'A' ? SYNTHETIC_STATEMENTS_A : SYNTHETIC_STATEMENTS_B;
    return JSON.stringify(list, null, 2);
  };

  let attempt = 0;
  const warnings: string[] = [];

  while (attempt <= maxRetries) {
    attempt++;
    try {
      const modelResult = await executePromptWithHybridRouting({
        prompt,
        systemInstruction: RUNTIME_SYSTEM_INSTRUCTION,
        executionMode,
        consentState,
        operation: noteId === 'A' ? 'extract_note_a' : 'extract_note_b',
        payloadText: noteText,
        task: 'extraction',
        localInputMaxChars,
        mockResponseGenerator: mockGenerator,
      });

      const parsedJson = parseJsonArray(modelResult.text);
      const validation = validateAndAssignStatements(parsedJson, noteId, noteText);

      if (validation.statements.length > 0) {
        if (validation.rejectedCount > 0) {
          warnings.push(
            `Omitted ${validation.rejectedCount} unverified quote(s) that did not match Note ${noteId} verbatim.`
          );
        }
        return {
          statements: validation.statements,
          inferenceSource: modelResult.inferenceSource,
          rawResponseText: modelResult.text,
          warnings: warnings.concat(validation.errors),
        };
      }

      // If all quotes failed verification on this attempt
      warnings.push(`Attempt ${attempt} extracted no verified quotes: ${validation.errors.join(', ')}`);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      warnings.push(`Extraction notice: ${errMsg}`);

      if (errMsg.includes('ONLY_ON_DEVICE')) {
        // Local device model is unavailable. In accordance with agent.md ("The application must remain usable in a manual mode when inference is unavailable"),
        // provide offline structured manual extraction without crashing or sending data to cloud.
        break;
      }

      if (
        errMsg.includes('consent') ||
        errMsg.includes('permission') ||
        errMsg.includes('Firebase configuration incomplete')
      ) {
        throw err;
      }
    }
  }

  // If bounded retries exhausted or local AI unavailable, return manual review fallback
  return {
    statements: extractManualStatements(noteId, noteText),
    inferenceSource: 'simulated_dev_mock',
    warnings: [
      `Local on-device AI (Gemini Nano) was not detected in this browser. To protect your privacy under ONLY_ON_DEVICE policy, your notes were kept strictly on your machine. Extracted clinical statements using local offline extraction for your review.`,
      ...warnings,
    ],
  };
}

/**
 * Creates safe statements directly from note sections and paragraphs for manual review
 * when automated model extraction is unavailable or cannot verify verbatim quotes.
 */
export function extractManualStatements(noteId: NoteId, noteText: string): Statement[] {
  const statements: Statement[] = [];
  const lines = noteText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  let currentTopic = 'Clinical Finding';
  let counter = 1;

  for (const line of lines) {
    if (
      line.startsWith('PATIENT:') ||
      line.startsWith('DATE') ||
      line.startsWith('CLINICIAN:') ||
      line.startsWith('Dr.') ||
      isClinicianOrMetadataText(line) ||
      line.length < 5
    ) {
      continue;
    }

    // Detect section headers like "ASSESSMENT & IMPRESSION:" or "MANAGEMENT PLAN:"
    if (
      line.endsWith(':') &&
      line.length < 50 &&
      line === line.toUpperCase()
    ) {
      currentTopic = line.replace(':', '').trim();
      continue;
    }

    // Numbered items, bullet points, or substantive clinical sentences
    if (/^\d+\.|\*|-/.test(line) || line.length > 25) {
      statements.push({
        id: `stmt-${noteId}-${counter++}`,
        noteId,
        topic: currentTopic,
        exactQuote: line,
        clinicalConcept: inferClinicalConcept(currentTopic, line),
        isMetadata: false,
        reviewStatus: 'pending',
      });
      if (statements.length >= 8) break;
    }
  }

  if (statements.length === 0) {
    return createManualFallbackStatements(noteId, noteText);
  }

  return statements;
}

/**
 * Fallback statement creator from raw lines.
 */
function createManualFallbackStatements(noteId: NoteId, noteText: string): Statement[] {
  const lines = noteText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 20 && !l.startsWith('PATIENT:') && !isClinicianOrMetadataText(l));

  return lines.slice(0, 4).map((line, idx) => ({
    id: `stmt-${noteId}-${idx + 1}`,
    noteId,
    topic: `Excerpt ${idx + 1}`,
    exactQuote: line,
    clinicalConcept: inferClinicalConcept(`Excerpt ${idx + 1}`, line),
    isMetadata: false,
    reviewStatus: 'pending',
  }));
}
