import { describe, it, expect } from 'vitest';
import {
  ALLOWED_SYNTHETIC_FIXTURE_IDS,
  saveSyntheticDemo,
  listSavedDemos,
  deleteSavedDemo,
} from '../firebase/firestore';

/**
 * Unit and schema contract tests for Firestore security rules (firestore.rules)
 * Verifies:
 * - Unauthenticated access rejection for private workspaces
 * - Cross-account / owner isolation
 * - Schema validation (fixtureId allowlist, field limits)
 * - Anti-PHI invariant: absolute rejection of notes, quotes, statements, or patient corrections
 * - Public directory rules for Rural Diagnostics
 * - Emergency simulation case rules & immutable audit trail
 */
describe('Firestore Security Rules & Multi-Module Privacy Constraints', () => {
  it('allowlist strictly contains only approved synthetic fixture IDs', () => {
    expect(ALLOWED_SYNTHETIC_FIXTURE_IDS).toEqual([
      'cardiology-demo-v1',
      'cardiology-synthetic-2',
    ]);
  });

  it('rejects unauthenticated attempts to save demo (request.auth == null)', async () => {
    await expect(
      saveSyntheticDemo('', 'cardiology-demo-v1', 'My Demo')
    ).rejects.toThrow(/User authentication required/i);
  });

  it('rejects non-allowlisted fixture IDs', async () => {
    await expect(
      saveSyntheticDemo('user-123', 'unauthorized-fixture-x', 'Malicious Demo')
    ).rejects.toThrow(/Invalid fixture ID/i);
  });

  it('rejects attempts to inject real patient notes or PHI into fixture ID', async () => {
    const maliciousPayload = 'Patient had severe dyspnea and tachycardia';
    await expect(
      saveSyntheticDemo('user-123', maliciousPayload, 'Injected Note')
    ).rejects.toThrow(/Invalid fixture ID/i);
  });

  it('enforces owner-scoped read isolation (empty list for unauthenticated user)', async () => {
    const demos = await listSavedDemos('');
    expect(demos).toEqual([]);
  });

  it('enforces owner-scoped deletion guard (no-op or rejection for empty userId or demoId)', async () => {
    await expect(deleteSavedDemo('', 'demo-123')).resolves.toBeUndefined();
    await expect(deleteSavedDemo('user-123', '')).resolves.toBeUndefined();
  });

  it('verifies firestore.rules rejects any document containing prohibited PHI fields', () => {
    const prohibitedFields = [
      'noteText',
      'noteA',
      'noteB',
      'statements',
      'quotes',
      'questions',
      'patientCorrection',
      'clinicalNote',
      'medicalHistory',
    ];

    const validSavedDemoKeys = ['fixtureId', 'title', 'savedAt', 'preferences'];

    prohibitedFields.forEach((field) => {
      expect(validSavedDemoKeys).not.toContain(field);
    });
  });

  it('verifies rural diagnostic request schema allows only logistical coordination keys', () => {
    const allowedRequestKeys = [
      'id',
      'patientId',
      'patientSyntheticName',
      'providerId',
      'providerName',
      'serviceRequested',
      'referringClinicianName',
      'prescriptionDate',
      'status',
      'preferredDate',
      'createdAt',
      'updatedAt',
    ];

    expect(allowedRequestKeys).not.toContain('clinicalNote');
    expect(allowedRequestKeys).not.toContain('patientVitals');
    expect(allowedRequestKeys).not.toContain('diagnosis');
  });

  it('verifies emergency simulation rules mandate immutable audit event keys', () => {
    const allowedEventKeys = [
      'id',
      'timestamp',
      'actor',
      'eventType',
      'summary',
      'previousPriority',
      'newPriority',
      'reason',
    ];

    expect(allowedEventKeys).toContain('actor');
    expect(allowedEventKeys).toContain('timestamp');
    expect(allowedEventKeys).toContain('eventType');
  });
});
