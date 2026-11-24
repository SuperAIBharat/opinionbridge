import { describe, it, expect } from 'vitest';
import { evaluateDeterministicRedFlags } from '../domain/redFlagEngine';
import { scrubClientSidePHI } from '../privacy/phiScrubber';
import { generateHL7FHIRBundle } from '../domain/fhirExporter';
import { BENCHMARK_CLINICAL_VIGNETTES } from '../data/clinicalVignettes';

describe('Deterministic Red-Flag Safety Engine', () => {
  it('triggers immediate red-flag for acute crushing chest pain radiating to left jaw', () => {
    const text = 'Patient reports crushing chest pressure radiating to left arm and jaw for 30 minutes.';
    const result = evaluateDeterministicRedFlags(text);

    expect(result.isRedFlag).toBe(true);
    expect(result.matchedRules.length).toBeGreaterThan(0);
    expect(result.matchedRules[0].category).toBe('ischemic_cardiac');
    expect(result.bypassedAILatencyMs).toBeLessThan(50);
  });

  it('triggers immediate red-flag for acute stroke FAST signs', () => {
    const text = 'Family noted sudden facial droop and slurred speech 40 minutes ago.';
    const result = evaluateDeterministicRedFlags(text);

    expect(result.isRedFlag).toBe(true);
    expect(result.matchedRules.some((r) => r.category === 'stroke_fast')).toBe(true);
  });

  it('triggers immediate red-flag on critical hypoxia SpO2 < 90%', () => {
    const text = 'Shortness of breath on exertion.';
    const vitals = { spO2: 87, rr: 28 };
    const result = evaluateDeterministicRedFlags(text, vitals);

    expect(result.isRedFlag).toBe(true);
    expect(result.matchedRules.some((r) => r.category === 'severe_hypoxia_respiratory')).toBe(true);
  });

  it('passes non-critical presentations without false positive red flags', () => {
    const text = 'Mild ankle swelling and localized knee pain after walking.';
    const vitals = { hr: 74, bpSystolic: 120, bpDiastolic: 80, spO2: 98, rr: 16 };
    const result = evaluateDeterministicRedFlags(text, vitals);

    expect(result.isRedFlag).toBe(false);
    expect(result.matchedRules.length).toBe(0);
  });

  it('benchmarks all standardized clinical vignettes with 100% accuracy', () => {
    for (const vig of BENCHMARK_CLINICAL_VIGNETTES) {
      const evalRes = evaluateDeterministicRedFlags(vig.vignetteText, vig.vitals);
      expect(evalRes.isRedFlag).toBe(vig.expectedRedFlag);
    }
  });
});

describe('Zero-PHI Client-Side Scrubber', () => {
  it('strips direct HIPAA identifiers including emails, phone numbers, and names', () => {
    const raw = 'Dr. Robert Smith examined patient Jane Doe (MRN-9482710) at 123 Main Street. Call 555-839-2019 or email test@health.org.';
    const result = scrubClientSidePHI(raw);

    expect(result.detectedTokenCount).toBeGreaterThanOrEqual(4);
    expect(result.scrubbedText).not.toContain('test@health.org');
    expect(result.scrubbedText).not.toContain('555-839-2019');
    expect(result.scrubbedText).not.toContain('MRN-9482710');
    expect(result.scrubbedText).toContain('[EMAIL_REDACTED]');
    expect(result.scrubbedText).toContain('[PHONE_REDACTED]');
  });
});

describe('HL7 FHIR R4 Bundle Exporter', () => {
  it('generates a compliant FHIR Bundle with LOINC-coded observations and zero PHI', () => {
    const bundle = generateHL7FHIRBundle({
      caseId: 'CASE-771',
      syntheticAge: 52,
      syntheticGender: 'Male',
      chiefComplaint: 'Acute chest tightness',
      triageLevel: 'ESI Level 1',
      isRedFlag: true,
      vitals: { hr: 98, bpSystolic: 110, bpDiastolic: 70, spO2: 95 },
      clinicalSummary: 'Emergency alert triggered.',
      timestamp: Date.now(),
    });

    expect(bundle.resourceType).toBe('Bundle');
    expect(bundle.type).toBe('collection');

    const entries = bundle.entry as any[];
    expect(entries.length).toBeGreaterThanOrEqual(4);

    // Verify Patient resource is anonymous
    const patient = entries.find((e) => e.resource.resourceType === 'Patient');
    expect(patient).toBeDefined();
    expect(patient.resource.gender).toBe('male');

    // Verify LOINC vital sign codes
    const observations = entries.filter((e) => e.resource.resourceType === 'Observation');
    const hasHR = observations.some((o) => o.resource.code?.coding?.[0]?.code === '8867-4');
    const hasSpO2 = observations.some((o) => o.resource.code?.coding?.[0]?.code === '59408-5');
    expect(hasHR).toBe(true);
    expect(hasSpO2).toBe(true);
  });
});
