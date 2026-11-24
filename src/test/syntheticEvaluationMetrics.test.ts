import { describe, it, expect } from 'vitest';
import {
  SYNTHETIC_NOTE_A,
  SYNTHETIC_NOTE_B,
  SYNTHETIC_STATEMENTS_A,
  SYNTHETIC_STATEMENTS_B,
} from '../data/syntheticExamples';
import {
  validateAndAssignStatements,
  validateAndFilterComparisons,
  verifyQuoteInNote,
} from '../ai/validateEvidence';
import { extractManualStatements } from '../ai/extract';

describe('Synthetic Benchmark Evaluation Metrics (Point 13)', () => {
  const evaluatedCases = [
    {
      caseId: 'cardiology-synthetic-case-1',
      title: 'Cardiology Evaluation (Metoprolol vs Amlodipine)',
      noteA: SYNTHETIC_NOTE_A,
      noteB: SYNTHETIC_NOTE_B,
      rawStatementsA: SYNTHETIC_STATEMENTS_A,
      rawStatementsB: SYNTHETIC_STATEMENTS_B,
    },
  ];

  it('evaluates exact-quote validity rate on labeled synthetic cases (100% exact match required)', () => {
    let totalQuotes = 0;
    let validQuotes = 0;

    for (const c of evaluatedCases) {
      for (const item of c.rawStatementsA) {
        totalQuotes++;
        if (verifyQuoteInNote(item.exactQuote, c.noteA)) {
          validQuotes++;
        }
      }
      for (const item of c.rawStatementsB) {
        totalQuotes++;
        if (verifyQuoteInNote(item.exactQuote, c.noteB)) {
          validQuotes++;
        }
      }
    }

    const validityRate = (validQuotes / totalQuotes) * 100;
    expect(totalQuotes).toBe(10);
    expect(validQuotes).toBe(10);
    expect(validityRate).toBe(100);
  });

  it('evaluates citation coverage: direct comparisons must cite verified IDs from BOTH notes', () => {
    const case1 = evaluatedCases[0];
    const validationA = validateAndAssignStatements(case1.rawStatementsA, 'A', case1.noteA);
    const validationB = validateAndAssignStatements(case1.rawStatementsB, 'B', case1.noteB);

    const allConfirmed = [...validationA.statements, ...validationB.statements];

    const rawComparisons = [
      {
        topic: 'Medication Strategy',
        relation: 'explicit_difference' as const,
        statementIds: ['stmt-A-2', 'stmt-B-2'],
        plainLanguageSummary: 'Note A initiates Metoprolol; Note B recommends transitioning to Amlodipine.',
        clinicianQuestion: 'Could we discuss the relative merits of continuing Metoprolol versus switching to Amlodipine?',
        caveat: 'Evaluated 3 weeks apart.',
      },
      {
        topic: 'Diagnostic Testing Strategy',
        relation: 'explicit_difference' as const,
        statementIds: ['stmt-A-4', 'stmt-B-4'],
        plainLanguageSummary: 'Note A ordered Exercise Treadmill Stress Echo; Note B recommended CCTA.',
        clinicianQuestion: 'Would an exercise treadmill stress echo or CCTA be more appropriate given my symptoms?',
        caveat: 'Differences reflect varying diagnostic imaging modalities.',
      },
      {
        topic: 'PRN Nitroglycerin',
        relation: 'appears_consistent' as const,
        statementIds: ['stmt-A-3', 'stmt-B-3'],
        plainLanguageSummary: 'Both clinicians agree on maintaining sublingual Nitroglycerin 0.4mg PRN for acute episodes.',
        clinicianQuestion: 'Are there any updated guidelines on when to take the PRN nitroglycerin?',
        caveat: 'Both clinicians recommend the same dosage.',
      },
      {
        topic: 'Dietary Modification',
        relation: 'mentioned_in_one_note' as const,
        statementIds: ['stmt-A-4'], // Note A mentioned diet, Note B omitted
        plainLanguageSummary: 'Low-sodium Mediterranean diet was discussed in Note A; omitted in Note B.',
        clinicianQuestion: 'Should I continue the low-sodium Mediterranean diet discussed in Note A?',
        caveat: 'Omission in Note B is not a clinical contradiction.',
      },
    ];

    const comparisonResult = validateAndFilterComparisons(rawComparisons, allConfirmed);

    expect(comparisonResult.rejectedCount).toBe(0);
    expect(comparisonResult.comparisons).toHaveLength(4);

    // Citation coverage metric:
    for (const comp of comparisonResult.comparisons) {
      expect(comp.statementIds.length).toBeGreaterThan(0);
      for (const id of comp.statementIds) {
        expect(allConfirmed.some((s) => s.id === id)).toBe(true);
      }
    }
  });

  it('strictly rejects unsupported findings: zero invalid evidence displayed as valid', () => {
    const case1 = evaluatedCases[0];
    const validationA = validateAndAssignStatements(case1.rawStatementsA, 'A', case1.noteA);
    const allConfirmed = [...validationA.statements];

    const unsupportedComparisons = [
      {
        topic: 'Fabricated Topic',
        relation: 'explicit_difference' as const,
        statementIds: ['stmt-nonexistent-99', 'stmt-fake-100'],
        plainLanguageSummary: 'Fabricated finding without evidence.',
        clinicianQuestion: 'Why?',
        caveat: 'Limitation caveat',
      },
      {
        topic: 'Unilateral Disagreement',
        relation: 'explicit_difference' as const,
        statementIds: ['stmt-A-1'], // Only Note A cited
        plainLanguageSummary: 'Claiming disagreement without Note B.',
        clinicianQuestion: 'Why?',
        caveat: 'Limitation caveat',
      },
    ];

    const filterResult = validateAndFilterComparisons(unsupportedComparisons, allConfirmed);

    // Both must be rejected:
    expect(filterResult.comparisons).toHaveLength(0);
    expect(filterResult.rejectedCount).toBe(2);
    expect(filterResult.errors.length).toBe(2);
  });

  it('measures manual workflow abstentions and fallback without loss of notes', () => {
    const manualA = extractManualStatements('A', SYNTHETIC_NOTE_A);
    const manualB = extractManualStatements('B', SYNTHETIC_NOTE_B);

    expect(manualA.length).toBeGreaterThan(0);
    expect(manualB.length).toBeGreaterThan(0);

    for (const stmt of manualA) {
      expect(stmt.noteId).toBe('A');
      expect(verifyQuoteInNote(stmt.exactQuote, SYNTHETIC_NOTE_A)).toBe(true);
    }
  });
});
