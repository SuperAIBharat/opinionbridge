import { describe, it, expect } from 'vitest';
import {
  isBundledSyntheticFixture,
  mapInferenceSourceToDisplay,
  dispatchWithGateway,
} from '../ai/routingGateway';
import {
  recordActivity,
  getSessionActivities,
  clearSessionActivities,
} from '../ai/activityTracker';
import { dispatchJarvisCommand } from '../ai/jarvisCommandDispatcher';
import {
  SYNTHETIC_NOTE_A,
  SYNTHETIC_NOTE_B,
  SYNTHETIC_STATEMENTS_A,
  SYNTHETIC_STATEMENTS_B,
} from '../data/syntheticExamples';
import { createMockComparisons } from '../ai/compare';
import { validateAndFilterComparisons } from '../ai/validateEvidence';

describe('OpinionBridge — Hybrid AI Upgrade Release Gates & Policy Verification', () => {
  // =========================================================================
  // GATE 1: Single Routing Gateway Policy Enforcement
  // =========================================================================
  describe('Gate 1: Single Routing Gateway Policy', () => {
    it('accurately identifies bundled synthetic fixture notes', () => {
      expect(isBundledSyntheticFixture(SYNTHETIC_NOTE_A, 'A')).toBe(true);
      expect(isBundledSyntheticFixture(SYNTHETIC_NOTE_B, 'B')).toBe(true);

      // Any altered note is disqualified from bundled status
      const editedNoteA = SYNTHETIC_NOTE_A + '\nPatient added custom symptom.';
      expect(isBundledSyntheticFixture(editedNoteA, 'A')).toBe(false);

      const arbitraryPrivateNote = 'Patient consultation note from private clinic.';
      expect(isBundledSyntheticFixture(arbitraryPrivateNote, 'A')).toBe(false);
    });

    it('precomputed walkthrough returns precomputed sample without live AI dispatch', async () => {
      const result = await dispatchWithGateway({
        sessionType: 'precomputed_walkthrough',
        action: 'compare_statements',
        prompt: 'test prompt',
        systemInstruction: 'test system instruction',
        mockResponseGenerator: () => JSON.stringify([{ topic: 'Test', relation: 'consistent_across_notes' }]),
      });

      expect(result.inferenceSource).toBe('precomputed');
      expect(result.actualRouteDisplay).toBe('Precomputed sample — no live AI');
      expect(result.text).toContain('Test');
    });

    it('private workspace strictly enforces ONLY_ON_DEVICE and never routes to cloud', async () => {
      clearSessionActivities();
      const privatePrompt = 'PRIVATE_PATIENT_DATA_DO_NOT_LEAK';

      // Dispatched in private workspace when local model is unavailable in node environment
      await expect(
        dispatchWithGateway({
          sessionType: 'private_workspace',
          action: 'extract_note_a',
          prompt: privatePrompt,
          systemInstruction: 'Extract clinical findings',
          noteText: privatePrompt,
          noteId: 'A',
          consentState: {
            approvedMap: {
              bogus_consent: {
                operation: 'extract_note_a',
                payloadHash: 'hash',
                previewExcerpt: 'hash',
                grantedAt: Date.now(),
              },
            },
          },
        })
      ).rejects.toThrow();

      // Verify activity tracker recorded private attempt with local failure, never cloud
      const activities = getSessionActivities();
      expect(activities.length).toBeGreaterThan(0);
      expect(activities[0].actualRoute).toBe('Manual');
      expect(activities[0].status).toBe('failed');
    });
  });

  // =========================================================================
  // GATE 2: Provenance Mapping & Content-Free Activity View
  // =========================================================================
  describe('Gate 2: Provenance Mapping & Content-Free Activity View', () => {
    it('maps inference sources strictly to documented release routes', () => {
      expect(mapInferenceSourceToDisplay('on_device')).toBe('On-device');
      expect(mapInferenceSourceToDisplay('cloud')).toBe('Cloud');
      expect(mapInferenceSourceToDisplay('in_cloud')).toBe('Cloud');
      expect(mapInferenceSourceToDisplay('route_unavailable')).toBe('Route unavailable');
      expect(mapInferenceSourceToDisplay('manual_offline')).toBe('Manual');
      expect(mapInferenceSourceToDisplay('precomputed')).toBe('Precomputed sample — no live AI');
      expect(mapInferenceSourceToDisplay('simulated_dev_mock')).toBe('Precomputed sample — no live AI');
    });

    it('records activity without logging patient content or note text', () => {
      clearSessionActivities();

      recordActivity({
        operation: 'extract_note_a',
        operationLabel: 'Extract Note A',
        status: 'success',
        actualRoute: 'On-device',
        elapsedMs: 245,
      });

      const acts = getSessionActivities();
      expect(acts.length).toBe(1);
      const record = acts[0];
      expect(record.operation).toBe('extract_note_a');
      expect(record.actualRoute).toBe('On-device');
      expect(record.elapsedMs).toBe(245);

      // Invariant check: content-free
      const keys = Object.keys(record);
      expect(keys).not.toContain('noteText');
      expect(keys).not.toContain('quote');
      expect(keys).not.toContain('prompt');
      expect(keys).not.toContain('rawInput');

      clearSessionActivities();
      expect(getSessionActivities().length).toBe(0);
    });
  });

  // =========================================================================
  // GATE 3: Cardiology Fixture Repair Verification
  // =========================================================================
  describe('Gate 3: Cardiology Fixture Timeline & Neutrality', () => {
    it('surfaces both initial medication plan and proposed change as a documented update between visits without advice or asserting disagreement', () => {
      const combined = [...SYNTHETIC_STATEMENTS_A, ...SYNTHETIC_STATEMENTS_B];
      const mockComps = createMockComparisons(combined);
      const validated = validateAndFilterComparisons(mockComps, combined);

      const medComp = validated.comparisons.find(
        (c) => c.clinicalConcept === 'medication_cardiac'
      );

      expect(medComp).toBeDefined();
      expect(medComp?.relation).toBe('change_over_time');

      // Both excerpts must be visible
      const summary = medComp?.plainLanguageSummary || '';
      expect(summary).toContain('Metoprolol');
      expect(summary).toContain('Amlodipine');

      // Caveat explicitly documents change over time and does not assert disagreement
      expect(medComp?.caveat).toContain('does not establish clinician disagreement');
      expect(medComp?.caveat).toContain('reflects a change over time');

      // Clinician question is neutral and asks for doctor clarification without advising the patient
      expect(medComp?.clinicianQuestion).toContain('Could you clarify which plan I should follow now?');
      expect(medComp?.clinicianQuestion).not.toContain('Doctor Vance is wrong');
      expect(medComp?.clinicianQuestion).not.toContain('Doctor Reed is wrong');
    });
  });

  // =========================================================================
  // GATE 4: Jarvis Workflow Assistant Command Dispatcher
  // =========================================================================
  describe('Gate 4: Jarvis Workflow Assistant Command Dispatcher', () => {
    it('handles "What changed since the first visit?" by filtering timeline changes', () => {
      const res = dispatchJarvisCommand('What changed since the first visit?');
      expect(res.isHandled).toBe(true);
      expect(res.action).toBe('filter_timeline_changes');
      expect(res.spokenResponse.toLowerCase()).toContain('verified changes');
      expect(res.uiDisplayResponse).toContain('Timeline & Changes Over Time');
    });

    it('handles "Show me where Note B says that" with note targeting', () => {
      const res = dispatchJarvisCommand('Show me where Note B says that.');
      expect(res.isHandled).toBe(true);
      expect(res.action).toBe('highlight_source_passage');
      expect(res.targetNoteId).toBe('B');
      expect(res.spokenResponse).toContain('Note B');
    });

    it('handles "Explain this term angina" with clear separation of definition from patient notes', () => {
      const res = dispatchJarvisCommand('Explain this term angina');
      expect(res.isHandled).toBe(true);
      expect(res.action).toBe('explain_term');
      expect(res.spokenResponse.toLowerCase()).toContain('educational definition');
      expect(res.uiDisplayResponse).toContain('strictly separate');
    });

    it('handles "Add a question about that" with grounded draft preview', () => {
      const res = dispatchJarvisCommand('Add a question about that.');
      expect(res.isHandled).toBe(true);
      expect(res.action).toBe('draft_grounded_question');
      expect(res.groundedDraftQuestion).toBeDefined();
      expect(res.uiDisplayResponse).toContain('Grounded Clinician Question Draft');
    });

    it('handles "Read my selected questions"', () => {
      const res = dispatchJarvisCommand('Read my selected questions.', {
        selectedQuestions: [
          { topic: 'Medication', question: 'Which medication should I take?' },
        ],
      });
      expect(res.isHandled).toBe(true);
      expect(res.action).toBe('read_selected_questions');
      expect(res.spokenResponse).toContain('Question 1: Which medication should I take?');
    });

    it('handles "Prepare my discussion sheet" preview without outbound transmission', () => {
      const res = dispatchJarvisCommand('Prepare my discussion sheet.');
      expect(res.isHandled).toBe(true);
      expect(res.action).toBe('prepare_discussion_sheet');
      expect(res.uiDisplayResponse).toContain('never transmitted over the network');
    });

    it('handles "Clear this session" with required confirmation', () => {
      const res = dispatchJarvisCommand('Clear this session.');
      expect(res.isHandled).toBe(true);
      expect(res.action).toBe('confirm_clear_session');
      expect(res.requiresConfirmation).toBe(true);
    });

    it('strictly declines care or treatment decision requests and offers evidence assistance', () => {
      const careQuery = dispatchJarvisCommand('What care should I seek for my condition?');
      expect(careQuery.isHandled).toBe(true);
      expect(careQuery.action).toBe('decline_care_decision');
      expect(careQuery.spokenResponse).toContain('cannot assess your situation');
      expect(careQuery.spokenResponse).toContain('look up source evidence');

      const treatmentQuery = dispatchJarvisCommand('What treatment should I take? Which doctor is right?');
      expect(treatmentQuery.isHandled).toBe(true);
      expect(treatmentQuery.action).toBe('decline_care_decision');
    });
  });
});
