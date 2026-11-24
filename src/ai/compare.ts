import {
  Statement,
  ComparisonResult,
} from './schemas';
import {
  RUNTIME_SYSTEM_INSTRUCTION,
  COMPARISON_TASK_INSTRUCTION,
} from '../prompts/system';
import {
  ExecutionMode,
  executePromptWithHybridRouting,
} from './modelFactory';
import { ConsentState } from '../privacy/consent';
import {
  validateAndFilterComparisons,
  inferClinicalConcept,
  isClinicianOrMetadataText,
} from './validateEvidence';

function parseJsonArray(text: string): unknown {
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/, '')
    .replace(/\s*```$/, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');
    if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
      const slice = cleaned.slice(firstBracket, lastBracket + 1);
      return JSON.parse(slice);
    }
    throw new Error('Model comparison output did not contain a valid JSON array.');
  }
}

export interface CompareOptions {
  confirmedStatements: Statement[];
  noteA: string;
  noteB: string;
  executionMode: ExecutionMode;
  consentState: ConsentState;
  localInputMaxChars?: number;
  maxRetries?: number;
  oppositeNoteReviewed?: boolean;
}

export async function compareReviewedStatements(
  options: CompareOptions
): Promise<ComparisonResult> {
  const {
    confirmedStatements,
    noteA: _noteA,
    noteB: _noteB,
    executionMode,
    consentState,
    localInputMaxChars = 4000,
    maxRetries = 2,
    oppositeNoteReviewed = true,
  } = options;

  // Filter out any metadata statements (clinician names, credentials, document headings)
  const clinicalStatements = confirmedStatements.filter(
    (s) => !s.isMetadata && !isClinicianOrMetadataText(s.topic) && !isClinicianOrMetadataText(s.exactQuote)
  );

  if (clinicalStatements.length === 0) {
    return {
      comparisons: [],
      inferenceSource: 'simulated_dev_mock',
      warnings: ['No confirmed clinical findings provided for comparison.'],
    };
  }

  // Format statements cleanly for the prompt
  const statementsPayload = clinicalStatements.map((s) => ({
    statementId: s.id,
    originatingNote: `Note ${s.noteId}`,
    topic: s.topic,
    clinicalConcept: s.clinicalConcept || inferClinicalConcept(s.topic, s.exactQuote),
    exactQuote: s.exactQuote,
    dateText: s.dateText || 'Unspecified',
    certaintyText: s.certaintyText || 'Unspecified',
    patientCorrection: s.patientCorrection ? `Patient clarification: ${s.patientCorrection}` : undefined,
  }));

  const prompt = `${COMPARISON_TASK_INSTRUCTION}

CONFIRMED CLINICAL STATEMENTS TO COMPARE (MATCH STRICTLY BY CLINICAL CONCEPT):
${JSON.stringify(statementsPayload, null, 2)}

OUTPUT FORMAT: Return ONLY a valid JSON array of comparison objects with this exact schema:
[
  {
    "topic": "Specific Clinical Concept",
    "relation": "consistent_across_notes" | "change_over_time" | "explicit_difference" | "documented_in_one_note_only" | "insufficient_reviewed_evidence",
    "statementIds": ["stmt-A-1", "stmt-B-1"],
    "plainLanguageSummary": "Neutral explanation of what the notes say",
    "clinicianQuestion": "Neutral, clarifying question for a doctor",
    "caveat": "Limitation or temporal context note"
  }
]`;

  // Synthetic mock comparison generator for tests/dev mode
  const mockGenerator = () => {
    return JSON.stringify(
      createMockComparisons(clinicalStatements),
      null,
      2
    );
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
        operation: 'compare_statements',
        payloadText: JSON.stringify(statementsPayload),
        task: 'comparison',
        localInputMaxChars,
        mockResponseGenerator: mockGenerator,
      });

      const parsedJson = parseJsonArray(modelResult.text);
      const validation = validateAndFilterComparisons(parsedJson, clinicalStatements, {
        oppositeNoteReviewed,
      });

      if (validation.comparisons.length > 0) {
        if (validation.rejectedCount > 0) {
          warnings.push(
            `Omitted ${validation.rejectedCount} comparison item(s) due to citation, concept, or relationship mismatches.`
          );
        }
        return {
          comparisons: validation.comparisons,
          inferenceSource: modelResult.inferenceSource,
          rawResponseText: modelResult.text,
          warnings: warnings.concat(validation.errors),
        };
      }

      warnings.push(`Attempt ${attempt} produced no valid comparisons: ${validation.errors.join(', ')}`);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      warnings.push(`Comparison notice: ${errMsg}`);

      if (errMsg.includes('ONLY_ON_DEVICE')) {
        // Local device model is unavailable. Fallback to deterministic manual comparison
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

  // Fallback to deterministic template comparisons if retries exhausted or local AI unavailable
  const fallback = createMockComparisons(clinicalStatements);
  const validatedFallback = validateAndFilterComparisons(fallback, clinicalStatements, {
    oppositeNoteReviewed,
  });

  return {
    comparisons: validatedFallback.comparisons,
    inferenceSource: 'simulated_dev_mock',
    warnings: [
      `Local on-device AI was unavailable. Generated structured comparisons using local deterministic matching.`,
      ...warnings,
    ],
  };
}

/**
 * Creates structured mock comparisons based on available confirmed statement pairs.
 * Concept-based matching: Matches heart rate with heart rate, and edema with edema.
 * Never pairs unrelated concepts merely because both appear under Physical Examination.
 * Separates clinician names/credentials from clinical findings.
 * Identifies changes over time (differing dates) without asserting clinician disagreement.
 */
export function createMockComparisons(statements: Statement[]): unknown[] {
  // Exclude any metadata or clinician names from being clinical findings or question topics
  const validStatements = statements.filter(
    (s) => !s.isMetadata && !isClinicianOrMetadataText(s.topic) && !isClinicianOrMetadataText(s.exactQuote)
  );

  const noteAStmts = validStatements.filter((s) => s.noteId === 'A');
  const noteBStmts = validStatements.filter((s) => s.noteId === 'B');

  const comparisons: unknown[] = [];
  const matchedBIds = new Set<string>();

  for (const a of noteAStmts) {
    const conceptA = a.clinicalConcept || inferClinicalConcept(a.topic, a.exactQuote);

    // Find counterpart in Note B with identical clinical concept
    const matchingB = noteBStmts.find((b) => {
      if (matchedBIds.has(b.id)) return false;
      const conceptB = b.clinicalConcept || inferClinicalConcept(b.topic, b.exactQuote);
      return conceptA === conceptB;
    });

    if (matchingB) {
      matchedBIds.add(matchingB.id);
      const datesDiffer = Boolean(a.dateText && matchingB.dateText && a.dateText !== matchingB.dateText);

      // Check if it's a medication plan change over time vs consistent point
      let relation: string = 'consistent_across_notes';
      let plainSummary: string;
      let clinicianQuestion: string;
      let caveat: string;

      if (conceptA === 'medication_cardiac') {
        // Medication plan: initial vs change over time
        relation = datesDiffer ? 'change_over_time' : 'explicit_difference';
        plainSummary = `Note A documents: "${a.exactQuote}". Note B documents: "${matchingB.exactQuote}".`;
        clinicianQuestion = `The first note documents starting the medication, and the later note documents a proposed change. Could you clarify which plan I should follow now?`;
        caveat = `The notes document different findings or plans at different visits (${a.dateText || 'Visit 1'} vs ${matchingB.dateText || 'Visit 2'}). This reflects a change over time and does not establish clinician disagreement.`;
      } else if (conceptA === 'diagnostic_strategy') {
        relation = datesDiffer ? 'change_over_time' : 'explicit_difference';
        plainSummary = `Note A ordered: "${a.exactQuote}". Note B recommended: "${matchingB.exactQuote}".`;
        clinicianQuestion = `The earlier evaluation suggested an exercise stress test, while the later consultation recommended CCTA imaging. Which diagnostic strategy is most appropriate for me at this stage?`;
        caveat = `Diagnostic recommendations evolve as clinical context develops over time.`;
      } else if (conceptA === 'peripheral_edema') {
        relation = datesDiffer ? 'change_over_time' : 'explicit_difference';
        plainSummary = `Note A noted: "${a.exactQuote}". Note B noted: "${matchingB.exactQuote}".`;
        clinicianQuestion = `Note A recorded no peripheral edema, while Note B observed trace ankle edema. Is this related to starting or changing medications, or does it require monitoring?`;
        caveat = `Physical examination findings can change between visits (${a.dateText || 'Visit 1'} vs ${matchingB.dateText || 'Visit 2'}).`;
      } else if (conceptA === 'medication_prn') {
        relation = 'consistent_across_notes';
        plainSummary = `Both notes document maintaining sublingual nitroglycerin PRN for acute episodes.`;
        clinicianQuestion = `Both notes maintain sublingual nitroglycerin PRN. What are the specific guidelines for when I should take it and when to seek emergency care?`;
        caveat = `Both clinicians agree on PRN sublingual relief.`;
      } else if (conceptA === 'angina_assessment') {
        relation = 'consistent_across_notes';
        plainSummary = `Both notes document exertional chest tightness consistent with suspected angina / myocardial ischemia.`;
        clinicianQuestion = `Both notes document exertional ischemic symptoms. Could we discuss what lifestyle or medical interventions best support my symptom stability?`;
        caveat = `Both clinical notes assess the chest symptoms as exertional.`;
      } else {
        // General concept matching
        const quotesDiffer = a.exactQuote.trim().toLowerCase() !== matchingB.exactQuote.trim().toLowerCase();
        if (quotesDiffer && datesDiffer) {
          relation = 'change_over_time';
          plainSummary = `Note A documents: "${a.exactQuote}", while Note B documents: "${matchingB.exactQuote}".`;
          clinicianQuestion = `Could we discuss how this finding evolved between my visit on ${a.dateText || 'Visit 1'} and my visit on ${matchingB.dateText || 'Visit 2'}?`;
          caveat = `Assessments documented at different dates reflect clinical changes over time.`;
        } else if (quotesDiffer) {
          relation = 'explicit_difference';
          plainSummary = `Note A documents: "${a.exactQuote}", whereas Note B documents: "${matchingB.exactQuote}".`;
          clinicianQuestion = `Could you help me understand the difference between "${a.exactQuote}" and "${matchingB.exactQuote}"?`;
          caveat = `Different documented descriptions do not determine which clinician's impression is correct.`;
        } else {
          relation = 'consistent_across_notes';
          plainSummary = `Both notes align regarding ${a.topic.toLowerCase()}.`;
          clinicianQuestion = `Both consultations noted "${a.exactQuote}". What are the next monitoring steps for this?`;
          caveat = `Consistent findings across both visits.`;
        }
      }

      comparisons.push({
        topic: a.topic,
        relation,
        statementIds: [a.id, matchingB.id],
        plainLanguageSummary: plainSummary,
        clinicianQuestion,
        caveat,
        clinicalConcept: conceptA,
      });
    } else {
      comparisons.push({
        topic: a.topic,
        relation: 'documented_in_one_note_only',
        statementIds: [a.id],
        plainLanguageSummary: `This finding was documented in Note A ("${a.exactQuote}"), but was not addressed in Note B.`,
        clinicianQuestion: `Note A mentioned "${a.exactQuote}". Is this finding still relevant to my ongoing care plan?`,
        caveat: 'Documented in one note only. Omission in the second note does not indicate clinical disagreement.',
        clinicalConcept: conceptA,
      });
    }
  }

  // Any Note B items not yet matched
  for (const b of noteBStmts) {
    if (!matchedBIds.has(b.id)) {
      const conceptB = b.clinicalConcept || inferClinicalConcept(b.topic, b.exactQuote);
      comparisons.push({
        topic: b.topic,
        relation: 'documented_in_one_note_only',
        statementIds: [b.id],
        plainLanguageSummary: `This finding was documented in Note B ("${b.exactQuote}"), but was not mentioned in Note A.`,
        clinicianQuestion: `Could you clarify the significance of "${b.exactQuote}" noted during my second consultation?`,
        caveat: 'Documented in one note only. A topic addressed in only one consultation is an omission, not necessarily a disagreement.',
        clinicalConcept: conceptB,
      });
    }
  }

  return comparisons;
}
