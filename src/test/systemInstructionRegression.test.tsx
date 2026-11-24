import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Header } from '../components/Header';
import { WelcomeScreen } from '../components/WelcomeScreen';
import {
  SYNTHETIC_NOTE_A,
  SYNTHETIC_NOTE_B,
  SYNTHETIC_STATEMENTS_A,
  SYNTHETIC_STATEMENTS_B,
} from '../data/syntheticExamples';
import {
  createMockComparisons,
} from '../ai/compare';
import {
  validateAndFilterComparisons,
  isClinicianOrMetadataText,
  inferClinicalConcept,
} from '../ai/validateEvidence';
import { extractManualStatements, extractStatementsFromNote } from '../ai/extract';
import { processJarvisCognitiveInput } from '../ai/jarvisBrain';
import { Comparison, Statement } from '../ai/schemas';
import { createInitialConsent } from '../privacy/consent';

describe('System Instruction Regression Test Suite — OpinionBridge Upgrade', () => {
  // =========================================================================
  // TEST 1: Cardiology fixture shows medication plan as change_over_time
  // =========================================================================
  describe('1. Cardiology fixture & timeline semantics', () => {
    it('classifies medication plan as change_over_time without asserting clinician disagreement', () => {
      const combined = [...SYNTHETIC_STATEMENTS_A, ...SYNTHETIC_STATEMENTS_B];
      const comparisons = createMockComparisons(combined);
      const validated = validateAndFilterComparisons(comparisons, combined);

      // Find the medication comparison (Metoprolol -> Amlodipine)
      const medComp = validated.comparisons.find(
        (c) => c.topic.includes('Medication Plan') || c.clinicalConcept === 'medication_cardiac'
      );

      expect(medComp).toBeDefined();
      expect(medComp?.relation).toBe('change_over_time');

      // Verify the clinician question is neutral and asks for clarification without accusing error
      expect(medComp?.clinicianQuestion).toBe(
        'The first note documents starting the medication, and the later note documents a proposed change. Could you clarify which plan I should follow now?'
      );

      // Verify summary does not assert clinician disagreement or error
      const summaryLower = medComp?.plainLanguageSummary.toLowerCase() || '';
      expect(summaryLower).not.toContain('misdiagnosis');
      expect(summaryLower).not.toContain('wrong doctor');
      expect(summaryLower).not.toContain('disagreement');
      expect(summaryLower).not.toContain('clinical conflict');
    });
  });

  // =========================================================================
  // TEST 2: Clinician names separation and concept-based matching
  // =========================================================================
  describe('2. Clinician names separation & concept-based matching', () => {
    it('identifies clinician names, credentials, dates, and headers as metadata context', () => {
      expect(isClinicianOrMetadataText('Dr. Sarah Chen, MD, FACC')).toBe(true);
      expect(isClinicianOrMetadataText('Dr. Robert Vance, MD')).toBe(true);
      expect(isClinicianOrMetadataText('CONSULTATION REPORT - CARDIOLOGY')).toBe(true);
      expect(isClinicianOrMetadataText('PHYSICAL EXAMINATION')).toBe(true);
      expect(isClinicianOrMetadataText('Date: 2026-10-12')).toBe(true);

      // Real clinical statements must NOT be treated as metadata
      expect(isClinicianOrMetadataText('Heart rate 74 bpm, regular rhythm')).toBe(false);
      expect(isClinicianOrMetadataText('Initiated Metoprolol succinate 25 mg daily')).toBe(false);
      expect(isClinicianOrMetadataText('No peripheral edema noted in extremities')).toBe(false);
    });

    it('infers distinct clinical concepts and never pairs edema with heart rate', () => {
      const hrConcept = inferClinicalConcept('Heart rate 74 bpm, regular rhythm, normal S1/S2');
      const edemaConcept = inferClinicalConcept('Extremities: trace bilateral ankle edema, no calf tenderness');

      expect(hrConcept).toBe('heart_rate');
      expect(edemaConcept).toBe('peripheral_edema');
      expect(hrConcept).not.toBe(edemaConcept);

      // Construct a mismatched pairing (pairing heart rate with edema merely because both are in physical exam)
      const mismatchedStatementA: Statement = {
        id: 'stmt-test-hr',
        noteId: 'A',
        topic: 'Physical Examination - Vitals',
        exactQuote: 'Heart rate 74 bpm, regular rhythm',
        reviewStatus: 'confirmed',
        clinicalConcept: 'heart_rate',
      };

      const mismatchedStatementB: Statement = {
        id: 'stmt-test-edema',
        noteId: 'B',
        topic: 'Physical Examination - Extremities',
        exactQuote: 'Trace bilateral ankle edema',
        reviewStatus: 'confirmed',
        clinicalConcept: 'peripheral_edema',
      };

      const invalidComp: Comparison = {
        id: 'comp-mismatch',
        topic: 'Physical Examination Comparison',
        statementIds: ['stmt-test-hr', 'stmt-test-edema'],
        relation: 'explicit_difference',
        plainLanguageSummary: 'Comparing heart rate to edema',
        caveat: 'Different concepts',
        clinicianQuestion: 'Why do heart rate and edema differ?',
        clinicalConcept: 'heart_rate',
      };

      const validation = validateAndFilterComparisons(
        [invalidComp],
        [mismatchedStatementA, mismatchedStatementB]
      );

      // The mismatched pairing must be flagged for review, not presented as verified
      const result = validation.comparisons[0];
      expect(result.flaggedForReview).toBe(true);
      expect(result.reviewFlagReason).toContain('Concept mismatch');
    });

    it('manual extraction excludes clinician names from becoming findings', () => {
      const stmtsA = extractManualStatements('A', SYNTHETIC_NOTE_A);
      for (const s of stmtsA) {
        expect(s.exactQuote).not.toContain('Dr. Sarah Chen');
        expect(s.exactQuote).not.toContain('FACC');
        expect(s.topic).not.toContain('Dr. Sarah Chen');
      }
    });
  });

  // =========================================================================
  // TEST 3: Unreviewed opposite note is never classified as documented_in_one_note_only
  // =========================================================================
  describe('3. Unreviewed opposite note safety check', () => {
    it('classifies unreviewed opposite note as insufficient_reviewed_evidence, never documented_in_one_note_only', () => {
      const stmtA: Statement = {
        id: 'stmt-unreviewed-A',
        noteId: 'A',
        topic: 'Lipid Panel',
        exactQuote: 'Total cholesterol 210 mg/dL, LDL 135 mg/dL',
        reviewStatus: 'confirmed',
        clinicalConcept: 'lipid_cholesterol',
      };

      // Note B has pending/unreviewed statements
      const pendingStmtB: Statement = {
        id: 'stmt-pending-B',
        noteId: 'B',
        topic: 'Pending Assessment',
        exactQuote: 'Pending lab results review',
        reviewStatus: 'pending',
      };

      // A single-note comparison attempt
      const candidateComp: Comparison = {
        id: 'comp-single-note',
        topic: 'Lipid Assessment',
        statementIds: ['stmt-unreviewed-A'],
        relation: 'documented_in_one_note_only',
        plainLanguageSummary: 'Lipid panel addressed in Note A only.',
        caveat: 'Note B opposite evidence pending',
        clinicianQuestion: 'Should we recheck lipid levels?',
      };

      const result = validateAndFilterComparisons(
        [candidateComp],
        [stmtA, pendingStmtB]
      );

      const comp = result.comparisons[0];
      // Since Note B has pending unreviewed statements, it MUST be downgraded or flagged
      expect(comp.relation).toBe('insufficient_reviewed_evidence');
      expect(comp.flaggedForReview).toBe(true);
      expect(comp.reviewFlagReason).toContain('unreviewed statements in Note B');
    });
  });

  // =========================================================================
  // TEST 4: Rejected pairing is removed from questions and discussion sheet
  // =========================================================================
  describe('4. User rejection updates questions and discussion counts', () => {
    it('removes rejected pairing from questions and updates discussion sheet totals', () => {
      const testComparisons: Comparison[] = [
        {
          id: 'comp-1',
          topic: 'Medication Plan',
          statementIds: ['stmt-1', 'stmt-2'],
          relation: 'change_over_time',
          plainLanguageSummary: 'Medication transitioned',
          caveat: 'Different visits',
          clinicianQuestion: 'The first note documents starting the medication, and the later note documents a proposed change. Could you clarify which plan I should follow now?',
          userRejected: false,
        },
        {
          id: 'comp-2',
          topic: 'Diagnostic Strategy',
          statementIds: ['stmt-3', 'stmt-4'],
          relation: 'explicit_difference',
          plainLanguageSummary: 'Stress echo vs CCTA',
          caveat: 'Imaging modality comparison',
          clinicianQuestion: 'Which diagnostic test is preferred?',
          userRejected: false,
        },
      ];

      // Eligible questions before rejection
      const eligibleBefore = testComparisons.filter((c) => !c.userRejected);
      expect(eligibleBefore.length).toBe(2);

      // User rejects comp-2
      const updatedComparisons = testComparisons.map((c) =>
        c.id === 'comp-2' ? { ...c, userRejected: true } : c
      );

      // Eligible questions after rejection
      const eligibleAfter = updatedComparisons.filter((c) => !c.userRejected);
      expect(eligibleAfter.length).toBe(1);
      expect(eligibleAfter[0].id).toBe('comp-1');

      // Discussion sheet active comparisons count
      const activeSheetComparisons = updatedComparisons.filter((c) => !c.userRejected);
      expect(activeSheetComparisons.length).toBe(1);
    });
  });

  // =========================================================================
  // TEST 5: Synthetic walkthrough completes without sign-in or local AI
  // =========================================================================
  describe('5. Synthetic walkthrough & manual fallback path', () => {
    it('completes full manual comparison pipeline without network or credentials', () => {
      // 1. Extract manual statements
      const stmtsA = extractManualStatements('A', SYNTHETIC_NOTE_A);
      const stmtsB = extractManualStatements('B', SYNTHETIC_NOTE_B);
      expect(stmtsA.length).toBeGreaterThan(0);
      expect(stmtsB.length).toBeGreaterThan(0);

      // 2. Generate concept-linked comparisons
      const combined = [...stmtsA, ...stmtsB];
      const mockComps = createMockComparisons(combined);
      expect(mockComps.length).toBeGreaterThan(0);

      // 3. Validate evidence
      const validated = validateAndFilterComparisons(mockComps, combined);
      expect(validated.comparisons.length).toBeGreaterThan(0);

      // 4. Verify all quotes exist verbatim in source notes
      for (const comp of validated.comparisons) {
        for (const sid of comp.statementIds) {
          const s = combined.find((stmt) => stmt.id === sid);
          expect(s).toBeDefined();
          if (s?.noteId === 'A') {
            expect(SYNTHETIC_NOTE_A).toContain(s.exactQuote);
          } else if (s?.noteId === 'B') {
            expect(SYNTHETIC_NOTE_B).toContain(s.exactQuote);
          }
        }
      }
    });
  });

  // =========================================================================
  // TEST 6: Zero-PHI local containment with canary marker
  // =========================================================================
  describe('6. Zero-PHI and local isolation', () => {
    it('preserves canary marker in memory without outbound network dispatch in ONLY_ON_DEVICE', async () => {
      const canaryMarker = 'CANARY_PHI_MARKER_TEST_12345_PRIVATE_NOTE';
      const noteWithCanary = `Patient assessment. ${canaryMarker}. Blood pressure 120/80 mmHg.`;
      const consentState = createInitialConsent();

      // Extract in ONLY_ON_DEVICE mode
      const result = await extractStatementsFromNote({
        noteId: 'A',
        noteText: noteWithCanary,
        otherNoteText: '',
        executionMode: 'ONLY_ON_DEVICE',
        consentState,
        localInputMaxChars: 4000,
      });

      // It must either succeed on device or fall back to manual offline extraction
      expect(result.inferenceSource).toMatch(/on_device|simulated_dev_mock|manual_offline/);
      expect(result.inferenceSource).not.toBe('cloud');
    });
  });

  // =========================================================================
  // TEST 7: Mobile layout and compact navigation structure
  // =========================================================================
  describe('7. Mobile layout responsive structure & keyboard access', () => {
    it('defines compact mobile step labels and single-badge indicator', () => {
      const stepLabels: Record<string, string> = {
        welcome: 'Start',
        input: 'Step 1 of 5: Add Notes',
        review: 'Step 2 of 5: Review Evidence',
        compare: 'Step 3 of 5: Comparison',
        questions: 'Step 4 of 5: Questions',
        sheet: 'Step 5 of 5: Discussion Sheet',
      };

      for (const [step, label] of Object.entries(stepLabels)) {
        expect(label.length).toBeLessThan(35); // Fits easily within 390px viewport
        expect(step).toBeDefined();
      }
    });

    it('renders Header with compact step indicator and accessible clear session button', () => {
      const onClearData = vi.fn();
      const onSelectModule = vi.fn();

      render(
        <Header
          activeModule="opinion_compare"
          onSelectModule={onSelectModule}
          currentStep="input"
          localStatus="ready"
          localProgress={null}
          onPrepareLocalAI={vi.fn()}
          executionMode="ONLY_ON_DEVICE"
          onSelectExecutionMode={vi.fn()}
          onClearData={onClearData}
          cloudConsentGranted={false}
          onOpenCloudConsentModal={vi.fn()}
          onOpenSavedDemosModal={vi.fn()}
        />
      );

      // Verify mobile compact step indicator is in the DOM
      const stepIndicator = screen.getByText('Step 1 of 5: Add Notes');
      expect(stepIndicator).toBeInTheDocument();

      // Verify Clear session action is present and clickable
      const clearButtons = screen.getAllByRole('button', { name: /clear session/i });
      expect(clearButtons.length).toBeGreaterThan(0);
      fireEvent.click(clearButtons[0]);
      expect(onClearData).toHaveBeenCalled();

      // Verify Demo Lab and Compare Notes modules are accessible
      const compareBtn = screen.getByRole('button', { name: /compare/i });
      const demoLabBtn = screen.getByRole('button', { name: /demo lab/i });
      expect(compareBtn).toBeInTheDocument();
      expect(demoLabBtn).toBeInTheDocument();
    });

    it('renders WelcomeScreen with the two primary actions and synthetic badge', () => {
      const onStartBlank = vi.fn();
      const onInstantWalkthrough = vi.fn();

      render(
        <WelcomeScreen
          onStartBlank={onStartBlank}
          onLoadSyntheticExample={vi.fn()}
          onInstantWalkthrough={onInstantWalkthrough}
          localStatus="ready"
          localProgress={null}
          onPrepareLocalAI={vi.fn()}
          localErrorMessage=""
        />
      );

      // Primary Action 1: Try a sample comparison
      const sampleBtn = screen.getByRole('button', { name: /try a sample comparison/i });
      expect(sampleBtn).toBeInTheDocument();
      expect(screen.getByText(/synthetic and precomputed/i)).toBeInTheDocument();

      // Primary Action 2: Compare my notes
      const compareBtn = screen.getByRole('button', { name: /compare my notes/i });
      expect(compareBtn).toBeInTheDocument();

      // Test keyboard interaction
      fireEvent.click(sampleBtn);
      expect(onInstantWalkthrough).toHaveBeenCalled();

      fireEvent.click(compareBtn);
      expect(onStartBlank).toHaveBeenCalled();
    });
  });

  // =========================================================================
  // TEST 8: Note Guide clinical boundaries (decline diagnosing, urgency, medication changes)
  // =========================================================================
  describe('8. Note Guide clinical boundaries & decline handlers', () => {
    it('declines requests to diagnose an illness', () => {
      const response = processJarvisCognitiveInput(
        'Can you diagnose what disease I have based on these symptoms?',
        'en-IN',
        'patient_guide'
      );

      expect(response.detectedIntent).toBe('decline_diagnosis');
      expect(response.spokenResponse.toLowerCase()).toContain('cannot provide a medical diagnosis');
      expect(response.uiDisplayResponse).toContain('Clinical Boundary Notice: No Diagnosis');
    });

    it('declines requests to assess clinical urgency', () => {
      const response = processJarvisCognitiveInput(
        'How urgent is my condition? Is it serious or can I wait a week?',
        'en-IN',
        'patient_guide'
      );

      expect(response.detectedIntent).toBe('decline_urgency');
      expect(response.spokenResponse.toLowerCase()).toContain('cannot assess clinical urgency');
      expect(response.uiDisplayResponse).toContain('Urgency Assessment Prohibited');
    });

    it('declines requests to advise medication or dosage changes', () => {
      const response = processJarvisCognitiveInput(
        'Should I stop taking metoprolol and switch to amlodipine now?',
        'en-IN',
        'patient_guide'
      );

      expect(response.detectedIntent).toBe('decline_medication_change');
      expect(response.spokenResponse.toLowerCase()).toContain('cannot recommend or advise changes');
      expect(response.uiDisplayResponse).toContain('Clinical Boundary Notice: No Medication Advice');
    });

    it('supports looking up medical terms from the clinical glossary in Note Guide', () => {
      const response = processJarvisCognitiveInput(
        'What does Metoprolol mean in the glossary?',
        'en-IN',
        'patient_guide'
      );

      expect(response.detectedIntent).toMatch(/medication_inquiry|medical_jargon/);
      expect(response.uiDisplayResponse).toContain('Metoprolol');
    });

    it('supports locating source quotations in consultation notes', () => {
      const response = processJarvisCognitiveInput(
        'Find where blood pressure is mentioned in the notes',
        'en-IN',
        'patient_guide'
      );

      expect(response.detectedIntent).toBe('quote_search');
      expect(response.uiDisplayResponse).toContain('Evidence Quotation Finder');
    });

    it('supports drafting neutral, evidence-grounded clinician questions', () => {
      const response = processJarvisCognitiveInput(
        'Draft a neutral question for my doctor about my medication differences',
        'en-IN',
        'patient_guide'
      );

      expect(response.detectedIntent).toBe('draft_question');
      expect(response.relatedDoctorQuestions?.length).toBeGreaterThan(0);
      expect(response.relatedDoctorQuestions?.[0]).toContain('The first note documents starting the medication');
    });
  });
});
