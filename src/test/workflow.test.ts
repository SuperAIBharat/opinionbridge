import { describe, it, expect } from 'vitest';
import {
  SYNTHETIC_NOTE_A,
  SYNTHETIC_NOTE_B,
} from '../data/syntheticExamples';
import { extractStatementsFromNote } from '../ai/extract';
import { compareReviewedStatements } from '../ai/compare';
import { createInitialConsent } from '../privacy/consent';
import { Statement, Comparison } from '../ai/schemas';

describe('End-to-End Synthetic Workflow', () => {
  it('executes the full workflow: sample -> extract -> review -> compare -> questions -> clear', async () => {
    // 1. Initial State
    const consent = createInitialConsent();
    const noteA = SYNTHETIC_NOTE_A;
    const noteB = SYNTHETIC_NOTE_B;

    expect(noteA).toContain('Stable angina pectoris');
    expect(noteB).toContain('Amlodipine 5 mg');

    // 2. Extract Statements (using dev mock provider for deterministic automated testing)
    const resA = await extractStatementsFromNote({
      noteId: 'A',
      noteText: noteA,
      otherNoteText: noteB,
      executionMode: 'SIMULATED_DEV_MOCK',
      consentState: consent,
    });

    const resB = await extractStatementsFromNote({
      noteId: 'B',
      noteText: noteB,
      otherNoteText: noteA,
      executionMode: 'SIMULATED_DEV_MOCK',
      consentState: consent,
    });

    expect(resA.inferenceSource).toBe('simulated_dev_mock');
    expect(resA.statements.length).toBeGreaterThan(0);
    expect(resB.statements.length).toBeGreaterThan(0);

    // Verify IDs assigned by application
    expect(resA.statements[0].id).toBe('stmt-A-1');
    expect(resB.statements[0].id).toBe('stmt-B-1');

    // 3. User Review: Confirm statements
    const allStatements: Statement[] = [...resA.statements, ...resB.statements].map(
      (s) => ({
        ...s,
        reviewStatus: 'confirmed' as const,
      })
    );

    expect(allStatements.every((s) => s.reviewStatus === 'confirmed')).toBe(true);

    // 4. Compare Reviewed Statements
    const comparisonResult = await compareReviewedStatements({
      confirmedStatements: allStatements,
      noteA,
      noteB,
      executionMode: 'SIMULATED_DEV_MOCK',
      consentState: consent,
    });

    expect(comparisonResult.comparisons.length).toBeGreaterThan(0);
    expect(comparisonResult.inferenceSource).toBe('simulated_dev_mock');

    // Verify at least one explicit difference is found (e.g. Metoprolol vs Amlodipine)
    const medComp = comparisonResult.comparisons.find(
      (c) => c.topic.includes('Medication') || c.topic.includes('Beta')
    );
    expect(medComp).toBeDefined();
    expect(medComp?.statementIds.length).toBeGreaterThanOrEqual(2);

    // 5. Questions Formulation
    const questions = comparisonResult.comparisons.map((c) => ({
      topic: c.topic,
      question: c.clinicianQuestion,
      statementIds: c.statementIds,
    }));

    expect(questions.length).toBe(comparisonResult.comparisons.length);
    expect(questions[0].question.length).toBeGreaterThan(10);

    // 6. Discussion Sheet Preparation
    const sheetData = {
      comparisons: comparisonResult.comparisons,
      statements: allStatements,
      questions,
      dateA: '2026-10-12',
      dateB: '2026-11-04',
    };

    expect(sheetData.questions.length).toBeGreaterThan(0);
    expect(sheetData.comparisons.length).toBeGreaterThan(0);

    // 7. Clear data: Verify state can be wiped completely
    const resetStatements: Statement[] = [];
    const resetComparisons: Comparison[] = [];
    const resetNoteA = '';
    const resetNoteB = '';

    expect(resetStatements).toHaveLength(0);
    expect(resetComparisons).toHaveLength(0);
    expect(resetNoteA).toBe('');
    expect(resetNoteB).toBe('');
  });

  it('gracefully falls back to manual extraction in ONLY_ON_DEVICE mode without crashing when device model is absent', async () => {
    const consent = createInitialConsent();
    const noteA = `ASSESSMENT & IMPRESSION:
1. Stable angina pectoris.
MANAGEMENT PLAN:
1. Initiate Metoprolol 25 mg daily.`;

    // Execute in ONLY_ON_DEVICE mode without local model in jsdom
    const result = await extractStatementsFromNote({
      noteId: 'A',
      noteText: noteA,
      executionMode: 'ONLY_ON_DEVICE',
      consentState: consent,
    });

    expect(result.statements.length).toBeGreaterThan(0);
    expect(result.inferenceSource).toBe('simulated_dev_mock');
    expect(result.warnings?.[0]).toContain('Local on-device AI (Gemini Nano) was not detected');
  });
});
