import {
  Statement,
  Comparison,
  RawExtractionItem,
  RawComparisonItem,
  NoteId,
  RawExtractionListSchema,
  RawComparisonListSchema,
} from './schemas';

/**
 * Normalizes text to handle common Unicode differences, smart quotes,
 * non-breaking spaces, and irregular whitespace for robust substring matching.
 */
export function normalizeForMatching(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Identifies whether an extracted text or topic represents clinician names,
 * credentials, headers, or metadata rather than a clinical finding.
 */
export function isClinicianOrMetadataText(text: string): boolean {
  const t = text.toLowerCase().trim();
  return (
    t.startsWith('dr.') ||
    t.startsWith('doctor') ||
    /\b(md|mbbs|do|facc|frcp)\b/i.test(t) ||
    t.includes('clinician:') ||
    t.includes('patient:') ||
    t.includes('date of consultation:') ||
    t.includes('date:') ||
    t.includes('reason for visit:') ||
    t.includes('consultation report') ||
    t.includes('physical examination') ||
    t.includes('assessment and plan') ||
    t.includes('management recommendations') ||
    t.includes('history of present illness')
  );
}

/**
 * Infers a normalized clinical concept key for statement pairing.
 * Guarantees that heart rate is compared with heart rate, and edema with edema,
 * rather than pairing unrelated items simply because both are in "Physical Examination".
 */
export function inferClinicalConcept(topic: string, quote: string = ''): string {
  const combined = `${topic} ${quote}`.toLowerCase();
  if (combined.includes('edema') || combined.includes('swelling')) return 'peripheral_edema';
  if (combined.includes('heart rate') || combined.includes('bpm') || combined.includes('pulse')) return 'heart_rate';
  if (combined.includes('blood pressure') || combined.includes('mmhg') || combined.includes('hypertension')) return 'blood_pressure';
  if (
    combined.includes('metoprolol') ||
    combined.includes('amlodipine') ||
    combined.includes('beta blocker') ||
    combined.includes('beta-blocker')
  ) {
    return 'medication_cardiac';
  }
  if (combined.includes('nitroglycerin') || combined.includes('prn')) return 'medication_prn';
  if (
    combined.includes('stress test') ||
    combined.includes('echocardiogram') ||
    combined.includes('ccta') ||
    combined.includes('angiography') ||
    combined.includes('diagnostic')
  ) {
    return 'diagnostic_strategy';
  }
  if (combined.includes('angina') || combined.includes('ischemia') || combined.includes('chest tightness')) {
    return 'angina_assessment';
  }
  if (combined.includes('lung') || combined.includes('breath') || combined.includes('auscultation')) {
    return 'pulmonary_exam';
  }
  return topic.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
}

/**
 * Checks whether an extracted quote occurs in the originating note.
 * Tries exact substring first, then normalized matching to handle Unicode/whitespace.
 */
export function verifyQuoteInNote(quote: string, noteText: string): boolean {
  if (!quote || !noteText) return false;
  if (noteText.includes(quote)) return true;

  const normalizedQuote = normalizeForMatching(quote);
  const normalizedNote = normalizeForMatching(noteText);
  return normalizedNote.includes(normalizedQuote);
}

/**
 * Validates raw extraction items against the originating note text,
 * assigns deterministic application IDs, and returns validated Statement objects.
 * Reject quotes that cannot be found in the originating note.
 * Separates clinician names/metadata from clinical findings.
 */
export function validateAndAssignStatements(
  rawItems: unknown,
  noteId: NoteId,
  noteText: string
): { statements: Statement[]; rejectedCount: number; errors: string[] } {
  const errors: string[] = [];
  const parsed = RawExtractionListSchema.safeParse(rawItems);

  if (!parsed.success) {
    return {
      statements: [],
      rejectedCount: 0,
      errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    };
  }

  const validStatements: Statement[] = [];
  let rejectedCount = 0;

  parsed.data.forEach((item: RawExtractionItem, index: number) => {
    // Check if the item is purely clinician names or metadata
    const isMeta =
      isClinicianOrMetadataText(item.topic) ||
      isClinicianOrMetadataText(item.exactQuote);

    if (isMeta) {
      rejectedCount++;
      errors.push(
        `Omitted metadata/clinician name from clinical findings: "${item.exactQuote}". Displayed as context only.`
      );
      return;
    }

    const quoteExists = verifyQuoteInNote(item.exactQuote, noteText);
    if (!quoteExists) {
      rejectedCount++;
      errors.push(
        `Rejected unverified quote for topic "${item.topic}": quote not found verbatim in Note ${noteId}.`
      );
      return;
    }

    // Application assigns statement ID and normalized clinical concept deterministically
    const statement: Statement = {
      id: `stmt-${noteId}-${index + 1}`,
      noteId,
      topic: item.topic.trim(),
      exactQuote: item.exactQuote.trim(),
      dateText: item.dateText ? item.dateText.trim() : undefined,
      certaintyText: item.certaintyText ? item.certaintyText.trim() : undefined,
      clinicalConcept: inferClinicalConcept(item.topic, item.exactQuote),
      isMetadata: false,
      reviewStatus: 'pending',
    };

    validStatements.push(statement);
  });

  return { statements: validStatements, rejectedCount, errors };
}

/**
 * Validates comparisons against the confirmed statements:
 * - Must use allowed relationship enums
 * - Must cite existing confirmed statement IDs
 * - Direct comparisons must cite statements from BOTH notes
 * - Verifies concepts match (e.g. Edema cannot be paired with Heart Rate)
 * - Flags rows for review if checks fail rather than presenting as verified
 * - Assigns application-managed comparison IDs
 */
export function validateAndFilterComparisons(
  rawItems: unknown,
  confirmedStatements: Statement[],
  options?: { oppositeNoteReviewed?: boolean }
): { comparisons: Comparison[]; rejectedCount: number; errors: string[] } {
  const errors: string[] = [];
  const parsed = RawComparisonListSchema.safeParse(rawItems);

  if (!parsed.success) {
    return {
      comparisons: [],
      rejectedCount: 0,
      errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    };
  }

  const statementMap = new Map<string, Statement>(
    confirmedStatements.map((s) => [s.id, s])
  );

  const validComparisons: Comparison[] = [];
  let rejectedCount = 0;

  parsed.data.forEach((item: RawComparisonItem, index: number) => {
    // 1. Verify all statement IDs exist in confirmed statements
    const referencedStatements: Statement[] = [];
    const missingIds: string[] = [];

    for (const sid of item.statementIds) {
      const stmt = statementMap.get(sid);
      if (stmt) {
        referencedStatements.push(stmt);
      } else {
        missingIds.push(sid);
      }
    }

    if (missingIds.length > 0) {
      rejectedCount++;
      errors.push(
        `Comparison "${item.topic}" cited invalid or unconfirmed statement ID(s): ${missingIds.join(', ')}`
      );
      return;
    }

    const noteIds = new Set(referencedStatements.map((s) => s.noteId));
    let flaggedForReview = false;
    let reviewFlagReason: string | undefined = undefined;

    // 2. Check concept consistency across paired statements
    if (referencedStatements.length >= 2) {
      const concepts = referencedStatements.map((s) => s.clinicalConcept || inferClinicalConcept(s.topic, s.exactQuote));
      const firstConcept = concepts[0];
      const allMatch = concepts.every((c) => c === firstConcept);

      if (!allMatch) {
        // Concept mismatch: e.g. Edema paired with Heart Rate
        flaggedForReview = true;
        reviewFlagReason = `Concept mismatch: Statements cover differing concepts (${concepts.join(' vs ')}).`;
        errors.push(`Comparison "${item.topic}" flagged: Concept mismatch between cited statements.`);
      }
    }

    // 3. Enforce evidence rules by relationship
    let assignedRelation = item.relation;

    // Check opposite note review status:
    // "An unreviewed, truncated, or failed extraction is never classified as 'documented in one note only' merely because a counterpart was not found."
    const hasPendingOpposite = confirmedStatements.some(
      (s) => !noteIds.has(s.noteId) && s.reviewStatus === 'pending'
    );
    const oppositeReviewed = options?.oppositeNoteReviewed !== false && !hasPendingOpposite;

    if (
      !oppositeReviewed &&
      (assignedRelation === 'documented_in_one_note_only' || assignedRelation === 'mentioned_in_one_note')
    ) {
      assignedRelation = 'insufficient_reviewed_evidence';
      flaggedForReview = true;
      reviewFlagReason = 'Opposite note has unreviewed statements in Note B; cannot assert one-note-only documentation.';
      errors.push(`Comparison "${item.topic}" flagged: Opposite note is unreviewed.`);
    }

    const isDirectComparison =
      assignedRelation === 'consistent_across_notes' ||
      assignedRelation === 'appears_consistent' ||
      assignedRelation === 'change_over_time' ||
      assignedRelation === 'explicit_difference';

    if (isDirectComparison) {
      // Must cite evidence from BOTH notes
      if (!noteIds.has('A') || !noteIds.has('B')) {
        rejectedCount++;
        errors.push(
          `Comparison "${item.topic}" claimed direct comparison ("${assignedRelation}") but did not cite evidence from both notes.`
        );
        return;
      }
    } else if (
      assignedRelation === 'documented_in_one_note_only' ||
      assignedRelation === 'mentioned_in_one_note'
    ) {
      // Must cite statements from only ONE note
      if (noteIds.has('A') && noteIds.has('B')) {
        rejectedCount++;
        errors.push(
          `Comparison "${item.topic}" claimed "documented_in_one_note_only" but cited statements from both notes.`
        );
        return;
      }
    }

    // Verify clinician names are not question topics
    if (isClinicianOrMetadataText(item.topic) || isClinicianOrMetadataText(item.clinicianQuestion)) {
      flaggedForReview = true;
      reviewFlagReason = reviewFlagReason
        ? `${reviewFlagReason}; Topic or question focuses on clinician identity or heading.`
        : 'Topic or question focuses on clinician identity rather than clinical findings.';
    }

    const comparison: Comparison = {
      id: `comp-${index + 1}`,
      topic: item.topic.trim(),
      relation: assignedRelation,
      statementIds: item.statementIds,
      plainLanguageSummary: item.plainLanguageSummary.trim(),
      clinicianQuestion: item.clinicianQuestion.trim(),
      caveat: item.caveat.trim(),
      flaggedForReview,
      reviewFlagReason,
      clinicalConcept: referencedStatements[0]?.clinicalConcept,
    };

    validComparisons.push(comparison);
  });

  return { comparisons: validComparisons, rejectedCount, errors };
}
