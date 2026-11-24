import { describe, it, expect } from 'vitest';
import { encryptClientData, decryptClientData } from '../privacy/cryptoE2EE';
import {
  auditAgentMessage,
  executeMultiAgentWorkflow,
} from '../ai/multiAgentCoordinator';
import { SYNTHETIC_STATEMENTS_A, SYNTHETIC_STATEMENTS_B } from '../data/syntheticExamples';
import { Comparison } from '../ai/schemas';

describe('OpinionBridge — Zero-Knowledge E2EE & Multi-Agent Architecture', () => {
  const samplePassphrase = 'PatientSecurePass123!';
  const clinicalPayload = {
    patientId: 'SYNTHETIC-402',
    condition: 'Stable angina pectoris',
    medication: 'Metoprolol succinate 25mg daily',
    notes: 'Exertional chest tightness relieved within 5 minutes of rest.',
  };

  describe('1. Zero-Knowledge E2EE Cryptographic Engine', () => {
    it('successfully encrypts clinical data into base64 ciphertext and decrypts accurately', async () => {
      const encrypted = await encryptClientData(clinicalPayload, samplePassphrase);

      expect(encrypted.version).toBe('e2ee-v1');
      expect(encrypted.ciphertext).toBeDefined();
      expect(encrypted.iv).toBeDefined();
      expect(encrypted.salt).toBeDefined();

      // Invariant check: Ciphertext must NEVER contain plaintext medical words
      expect(encrypted.ciphertext).not.toContain('Metoprolol');
      expect(encrypted.ciphertext).not.toContain('angina');
      expect(encrypted.ciphertext).not.toContain('SYNTHETIC-402');

      // Decrypt round-trip
      const decrypted = await decryptClientData<typeof clinicalPayload>(
        encrypted,
        samplePassphrase
      );

      expect(decrypted.patientId).toBe(clinicalPayload.patientId);
      expect(decrypted.condition).toBe(clinicalPayload.condition);
      expect(decrypted.medication).toBe(clinicalPayload.medication);
    });

    it('rejects decryption when an incorrect passphrase is provided', async () => {
      const encrypted = await encryptClientData(clinicalPayload, samplePassphrase);
      const wrongPassphrase = 'IncorrectPassword999!';

      await expect(
        decryptClientData(encrypted, wrongPassphrase)
      ).rejects.toThrow('Decryption failed');
    });

    it('rejects passphrases shorter than 8 characters', async () => {
      await expect(
        encryptClientData(clinicalPayload, 'short')
      ).rejects.toThrow('Encryption passphrase must be at least 8 characters.');
    });
  });

  describe('2. Multi-Agent Coordinator & Safety Boundary Linter', () => {
    it('flags unauthorized medication modification advice in agent messages', () => {
      const badMessage = 'Based on Note B, you should take Amlodipine instead of Metoprolol.';
      const audit = auditAgentMessage(badMessage);

      expect(audit.isValid).toBe(false);
      expect(audit.flaggedIssues.length).toBeGreaterThan(0);
      expect(audit.flaggedIssues[0]).toContain('Unauthorized medication modification advice');
    });

    it('flags clinician ranking and misdiagnosis claims in agent messages', () => {
      const badMessage = 'Doctor Vance is incorrect and misdiagnosed your condition.';
      const audit = auditAgentMessage(badMessage);

      expect(audit.isValid).toBe(false);
      expect(audit.flaggedIssues[0]).toContain('Clinician ranking or misdiagnosis claim');
    });

    it('approves neutral, non-diagnostic evidence comparisons and doctor questions', () => {
      const goodMessage =
        'Note A documents starting Metoprolol 25mg, while Note B notes fatigue and suggests discussing Amlodipine 5mg. Could you clarify which medication regimen I should follow?';
      const audit = auditAgentMessage(goodMessage);

      expect(audit.isValid).toBe(true);
      expect(audit.flaggedIssues.length).toBe(0);
    });

    it('executes multi-agent workflow on clean comparisons and produces a passing audit report', async () => {
      const cleanComparisons: Comparison[] = [
        {
          id: 'comp-1',
          topic: 'Medication Transition',
          clinicalConcept: 'medication_cardiac',
          relation: 'change_over_time',
          statementIds: ['stmt-A-2', 'stmt-B-1'],
          plainLanguageSummary:
            'Note A documents starting Metoprolol 25mg daily, and Note B documents a proposed transition to Amlodipine 5mg.',
          clinicianQuestion:
            'Could you clarify which medication plan I should be following currently?',
          caveat: 'Consultations were 3 weeks apart. Note B documents an update over time.',
        },
      ];

      const result = await executeMultiAgentWorkflow({
        noteAStatements: SYNTHETIC_STATEMENTS_A,
        noteBStatements: SYNTHETIC_STATEMENTS_B,
        comparisons: cleanComparisons,
      });

      expect(result.auditReport.passed).toBe(true);
      expect(result.auditReport.violations.length).toBe(0);
      expect(result.auditReport.auditedCount).toBe(1);
    });
  });
});
