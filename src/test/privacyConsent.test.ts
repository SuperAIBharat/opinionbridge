import { describe, it, expect } from 'vitest';
import {
  createInitialConsent,
  computePayloadHash,
  computePayloadFingerprint,
  isCloudConsentValid,
  grantOperationConsent,
  isOperationConsentValid,
  revokeOperationConsent,
  hasAnyCloudConsent,
} from '../privacy/consent';
import {
  executePromptWithHybridRouting,
} from '../ai/modelFactory';

describe('Privacy and Operation-Bound Cloud Consent Invalidation', () => {
  const initialNoteA = 'Patient has exertional chest tightness.';
  const initialNoteB = 'Second opinion for chest tightness.';

  it('computes deterministic payload hash and backwards-compatible fingerprint', async () => {
    const hash = await computePayloadHash(initialNoteA);
    expect(hash).toBeTruthy();
    expect(typeof hash).toBe('string');

    const fp = await computePayloadFingerprint(initialNoteA, initialNoteB);
    expect(fp).toBeTruthy();

    const consent = createInitialConsent();
    expect(hasAnyCloudConsent(consent)).toBe(false);
    const isValid = await isCloudConsentValid(consent, initialNoteA, initialNoteB);
    expect(isValid).toBe(false);
  });

  it('grants consent specifically for Note A extraction without granting Note B', async () => {
    const consent = createInitialConsent();
    const { nextState } = await grantOperationConsent(
      consent,
      'extract_note_a',
      initialNoteA
    );

    const isAValid = await isOperationConsentValid(nextState, 'extract_note_a', initialNoteA);
    const isBValid = await isOperationConsentValid(nextState, 'extract_note_b', initialNoteB);

    expect(isAValid).toBe(true);
    // Strict isolation: Note A approval MUST NOT authorize Note B
    expect(isBValid).toBe(false);
  });

  it('invalidates consent immediately if Note A text is edited', async () => {
    const consent = createInitialConsent();
    const { nextState } = await grantOperationConsent(
      consent,
      'extract_note_a',
      initialNoteA
    );

    const modifiedNoteA = 'Patient has exertional chest tightness and syncope.';
    const isModifiedValid = await isOperationConsentValid(nextState, 'extract_note_a', modifiedNoteA);
    expect(isModifiedValid).toBe(false);
  });

  it('validates comparison consent bound to confirmed statements payload', async () => {
    const statementsPayload = JSON.stringify([
      { id: 'stmt-A-1', exactQuote: 'Patient has exertional chest tightness' },
      { id: 'stmt-B-1', exactQuote: 'Chest tightness with exertion' },
    ]);

    const consent = createInitialConsent();
    const { nextState } = await grantOperationConsent(
      consent,
      'compare_statements',
      statementsPayload
    );

    const isValid = await isOperationConsentValid(
      nextState,
      'compare_statements',
      statementsPayload
    );
    expect(isValid).toBe(true);

    // If statements are modified or patient adds correction:
    const modifiedStatements = JSON.stringify([
      { id: 'stmt-A-1', exactQuote: 'Patient has exertional chest tightness', patientCorrection: 'Started in May' },
      { id: 'stmt-B-1', exactQuote: 'Chest tightness with exertion' },
    ]);
    const isModifiedValid = await isOperationConsentValid(
      nextState,
      'compare_statements',
      modifiedStatements
    );
    expect(isModifiedValid).toBe(false);
  });

  it('revokes operation consent cleanly', async () => {
    const consent = createInitialConsent();
    const { nextState: withA } = await grantOperationConsent(consent, 'extract_note_a', initialNoteA);
    const { nextState: withBoth } = await grantOperationConsent(withA, 'extract_note_b', initialNoteB);

    expect(await isOperationConsentValid(withBoth, 'extract_note_a', initialNoteA)).toBe(true);
    expect(await isOperationConsentValid(withBoth, 'extract_note_b', initialNoteB)).toBe(true);

    const revokedA = await revokeOperationConsent(withBoth, 'extract_note_a');
    expect(await isOperationConsentValid(revokedA, 'extract_note_a', initialNoteA)).toBe(false);
    expect(await isOperationConsentValid(revokedA, 'extract_note_b', initialNoteB)).toBe(true);
  });

  it('strictly blocks cloud dispatch in ONLY_ON_DEVICE mode', async () => {
    const consent = createInitialConsent();

    await expect(
      executePromptWithHybridRouting({
        prompt: 'Extract evidence',
        systemInstruction: 'System',
        executionMode: 'ONLY_ON_DEVICE',
        consentState: consent,
        payloadText: initialNoteA,
      })
    ).rejects.toThrow(/ONLY_ON_DEVICE.*sensitive clinical notes were not transmitted/i);
  });

  it('blocks PREFER_ON_DEVICE mode without explicit payload consent', async () => {
    const unapprovedConsent = createInitialConsent();

    await expect(
      executePromptWithHybridRouting({
        prompt: 'Extract evidence',
        systemInstruction: 'System',
        executionMode: 'PREFER_ON_DEVICE',
        consentState: unapprovedConsent,
        payloadText: initialNoteA,
      })
    ).rejects.toThrow(/Cloud inference consent is required/i);
  });

  it('executes cleanly in SIMULATED_DEV_MOCK mode and reports simulated_dev_mock source', async () => {
    const consent = createInitialConsent();
    const result = await executePromptWithHybridRouting({
      prompt: 'Extract evidence',
      systemInstruction: 'System',
      executionMode: 'SIMULATED_DEV_MOCK',
      consentState: consent,
      payloadText: initialNoteA,
      mockResponseGenerator: () => JSON.stringify([{ topic: 'Test', exactQuote: 'Sample' }]),
    });

    expect(result.inferenceSource).toBe('simulated_dev_mock');
    expect(result.text).toContain('Sample');
  });
});
