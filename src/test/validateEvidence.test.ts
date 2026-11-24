import { describe, it, expect } from 'vitest';
import {
  verifyQuoteInNote,
  normalizeForMatching,
  validateAndAssignStatements,
  validateAndFilterComparisons,
} from '../ai/validateEvidence';
import { Statement } from '../ai/schemas';

describe('Evidence Validation and Quote Matching', () => {
  const sampleNote = `CLINICAL IMPRESSION:
Patient diagnosed with stable angina pectoris.
Recommend starting Metoprolol succinate 25mg daily.
Follow-up in “three weeks” for treadmill stress test.`;

  it('matches exact quotes verbatim', () => {
    const quote = 'Patient diagnosed with stable angina pectoris.';
    expect(verifyQuoteInNote(quote, sampleNote)).toBe(true);
  });

  it('matches quotes with smart quotes and irregular whitespace', () => {
    expect(normalizeForMatching('“Test” \u00A0Text')).toBe('"Test" Text');

    // Note has curly quotes: “three weeks”
    // Query has straight quotes: "three weeks"
    const quoteWithStraightQuotes = 'Follow-up in "three weeks" for treadmill stress test.';
    expect(verifyQuoteInNote(quoteWithStraightQuotes, sampleNote)).toBe(true);

    // Multiple spaces and Unicode spaces
    const quoteWithSpaces = 'Patient  diagnosed \u00A0with  stable angina pectoris.';
    expect(verifyQuoteInNote(quoteWithSpaces, sampleNote)).toBe(true);
  });

  it('rejects quotes not found in the originating note', () => {
    const fakeQuote = 'Patient diagnosed with severe aortic stenosis.';
    expect(verifyQuoteInNote(fakeQuote, sampleNote)).toBe(false);
  });

  it('validates raw extractions and rejects fabricated quotes', () => {
    const rawItems = [
      {
        topic: 'Diagnosis',
        exactQuote: 'Patient diagnosed with stable angina pectoris.',
        dateText: '2026-10-12',
        certaintyText: 'confirmed',
      },
      {
        topic: 'Fabricated Diagnosis',
        exactQuote: 'Patient has acute myocardial infarction.',
        dateText: '',
        certaintyText: '',
      },
    ];

    const result = validateAndAssignStatements(rawItems, 'A', sampleNote);
    expect(result.statements).toHaveLength(1);
    expect(result.rejectedCount).toBe(1);
    expect(result.statements[0].id).toBe('stmt-A-1');
    expect(result.statements[0].topic).toBe('Diagnosis');
    expect(result.errors).toHaveLength(1);
  });

  it('assigns application-controlled IDs and rejects invalid schema input', () => {
    const invalidItems = { notAnArray: true };
    const result = validateAndAssignStatements(invalidItems, 'B', sampleNote);
    expect(result.statements).toHaveLength(0);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});

describe('Comparison Evidence Contract Enforcement', () => {
  const confirmedStatements: Statement[] = [
    {
      id: 'stmt-A-1',
      noteId: 'A',
      topic: 'Medication',
      exactQuote: 'Initiate Metoprolol 25mg daily.',
      reviewStatus: 'confirmed',
    },
    {
      id: 'stmt-B-1',
      noteId: 'B',
      topic: 'Medication',
      exactQuote: 'Discontinue Metoprolol; start Amlodipine 5mg.',
      reviewStatus: 'confirmed',
    },
    {
      id: 'stmt-A-2',
      noteId: 'A',
      topic: 'Diet',
      exactQuote: 'Recommend low-sodium diet.',
      reviewStatus: 'confirmed',
    },
  ];

  it('accepts valid explicit_difference with evidence from BOTH notes', () => {
    const rawComparisons = [
      {
        topic: 'Medication',
        relation: 'explicit_difference',
        statementIds: ['stmt-A-1', 'stmt-B-1'],
        plainLanguageSummary: 'Note A started Metoprolol, Note B transitioned to Amlodipine.',
        clinicianQuestion: 'Could we discuss transitioning from Metoprolol to Amlodipine?',
        caveat: 'Evaluated at different visits.',
      },
    ];

    const result = validateAndFilterComparisons(rawComparisons, confirmedStatements);
    expect(result.comparisons).toHaveLength(1);
    expect(result.comparisons[0].id).toBe('comp-1');
    expect(result.rejectedCount).toBe(0);
  });

  it('rejects explicit_difference when evidence is from only one note', () => {
    const invalidComparisons = [
      {
        topic: 'Medication',
        relation: 'explicit_difference',
        statementIds: ['stmt-A-1'], // Only Note A cited!
        plainLanguageSummary: 'Note A started Metoprolol.',
        clinicianQuestion: 'Why Metoprolol?',
        caveat: 'None',
      },
    ];

    const result = validateAndFilterComparisons(invalidComparisons, confirmedStatements);
    expect(result.comparisons).toHaveLength(0);
    expect(result.rejectedCount).toBe(1);
    expect(result.errors[0]).toContain('did not cite evidence from both notes');
  });

  it('rejects comparisons citing unconfirmed or missing statement IDs', () => {
    const missingIdComparisons = [
      {
        topic: 'Medication',
        relation: 'explicit_difference',
        statementIds: ['stmt-A-1', 'stmt-nonexistent-99'],
        plainLanguageSummary: 'Comparing notes.',
        clinicianQuestion: 'Question?',
        caveat: 'Caveat',
      },
    ];

    const result = validateAndFilterComparisons(missingIdComparisons, confirmedStatements);
    expect(result.comparisons).toHaveLength(0);
    expect(result.rejectedCount).toBe(1);
    expect(result.errors[0]).toContain('invalid or unconfirmed statement ID');
  });

  it('enforces mentioned_in_one_note to cite only one originating note', () => {
    // Valid mentioned_in_one_note
    const validOneNote = [
      {
        topic: 'Diet',
        relation: 'mentioned_in_one_note',
        statementIds: ['stmt-A-2'],
        plainLanguageSummary: 'Diet was discussed in Note A but omitted in Note B.',
        clinicianQuestion: 'Is low-sodium diet still advised?',
        caveat: 'Omission is not disagreement.',
      },
    ];
    const res1 = validateAndFilterComparisons(validOneNote, confirmedStatements);
    expect(res1.comparisons).toHaveLength(1);

    // Invalid mentioned_in_one_note citing both notes
    const invalidBothNotes = [
      {
        topic: 'Diet & Med',
        relation: 'mentioned_in_one_note',
        statementIds: ['stmt-A-1', 'stmt-B-1'], // Both cited!
        plainLanguageSummary: 'Summary',
        clinicianQuestion: 'Question',
        caveat: 'Caveat',
      },
    ];
    const res2 = validateAndFilterComparisons(invalidBothNotes, confirmedStatements);
    expect(res2.comparisons).toHaveLength(0);
    expect(res2.rejectedCount).toBe(1);
  });
});
