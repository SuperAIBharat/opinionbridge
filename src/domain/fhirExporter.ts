/**
 * HL7 FHIR R4 Handoff Bundle Generator
 * 
 * Clinical Interoperability Standard:
 * Translates de-identified triage findings, vital signs, and clinical summaries
 * into an HL7 FHIR Release 4 compliant JSON Bundle ready for hospital EHR ingestion.
 * Uses official LOINC codes for vital signs and SNOMED CT / ICD-10 placeholders.
 */

export interface FHIRInputData {
  caseId: string;
  syntheticAge: number;
  syntheticGender: string;
  chiefComplaint: string;
  triageLevel: string;
  isRedFlag: boolean;
  redFlagReason?: string;
  vitals?: {
    hr?: number;
    bpSystolic?: number;
    bpDiastolic?: number;
    rr?: number;
    spO2?: number;
    tempF?: number;
  };
  clinicalSummary: string;
  timestamp: number;
}

export function generateHL7FHIRBundle(data: FHIRInputData): Record<string, unknown> {
  const bundleId = `urn:uuid:bundle-${data.caseId.toLowerCase()}-${Date.now()}`;
  const patientRef = `urn:uuid:patient-anon-${data.caseId.toLowerCase()}`;
  const encounterRef = `urn:uuid:encounter-${data.caseId.toLowerCase()}`;
  const isoTime = new Date(data.timestamp).toISOString();

  const entries: Record<string, unknown>[] = [];

  // 1. Patient Resource (Zero-PHI / Anonymous)
  entries.push({
    fullUrl: patientRef,
    resource: {
      resourceType: 'Patient',
      id: `anon-${data.caseId.toLowerCase()}`,
      meta: {
        profile: ['http://hl7.org/fhir/StructureDefinition/Patient'],
        tag: [{ system: 'http://terminology.hl7.org/CodeSystem/v3-ObservationValue', code: 'ANON', display: 'Anonymous' }],
      },
      identifier: [
        {
          use: 'temp',
          system: 'https://opinionbridge.health/fhir/anonymous-patient-id',
          value: `ANON-${data.caseId}`,
        },
      ],
      gender: data.syntheticGender.toLowerCase() === 'female' ? 'female' : 'male',
      extension: [
        {
          url: 'http://hl7.org/fhir/StructureDefinition/patient-approximateAge',
          valueAge: {
            value: data.syntheticAge,
            unit: 'years',
            system: 'http://unitsofmeasure.org',
            code: 'a',
          },
        },
      ],
    },
  });

  // 2. Encounter Resource
  entries.push({
    fullUrl: encounterRef,
    resource: {
      resourceType: 'Encounter',
      id: `enc-${data.caseId.toLowerCase()}`,
      status: 'triaged',
      class: {
        system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode',
        code: 'EMER',
        display: 'emergency',
      },
      priority: {
        coding: [
          {
            system: 'http://terminology.hl7.org/CodeSystem/v3-ActPriority',
            code: data.isRedFlag ? 'CR' : 'UR',
            display: data.isRedFlag ? 'Callback results: Critical' : 'Urgent',
          },
        ],
        text: data.triageLevel,
      },
      subject: { reference: patientRef },
      period: { start: isoTime },
      reasonCode: [
        {
          text: data.chiefComplaint,
        },
      ],
    },
  });

  // 3. Vital Sign Observations (LOINC coded)
  if (data.vitals) {
    const v = data.vitals;

    // Heart Rate (LOINC 8867-4)
    if (v.hr !== undefined) {
      entries.push({
        fullUrl: `urn:uuid:obs-hr-${Date.now()}`,
        resource: {
          resourceType: 'Observation',
          status: 'final',
          category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'vital-signs' }] }],
          code: { coding: [{ system: 'http://loinc.org', code: '8867-4', display: 'Heart rate' }] },
          subject: { reference: patientRef },
          encounter: { reference: encounterRef },
          effectiveDateTime: isoTime,
          valueQuantity: { value: v.hr, unit: 'beats/min', system: 'http://unitsofmeasure.org', code: '/min' },
        },
      });
    }

    // Oxygen Saturation SpO2 (LOINC 59408-5)
    if (v.spO2 !== undefined) {
      entries.push({
        fullUrl: `urn:uuid:obs-spo2-${Date.now()}`,
        resource: {
          resourceType: 'Observation',
          status: 'final',
          category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'vital-signs' }] }],
          code: { coding: [{ system: 'http://loinc.org', code: '59408-5', display: 'Oxygen saturation in Arterial blood by Pulse oximetry' }] },
          subject: { reference: patientRef },
          encounter: { reference: encounterRef },
          effectiveDateTime: isoTime,
          valueQuantity: { value: v.spO2, unit: '%', system: 'http://unitsofmeasure.org', code: '%' },
          interpretation: v.spO2 < 90 ? [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation', code: 'LL', display: 'Critically low' }] }] : undefined,
        },
      });
    }

    // Blood Pressure (LOINC 85354-9)
    if (v.bpSystolic !== undefined || v.bpDiastolic !== undefined) {
      entries.push({
        fullUrl: `urn:uuid:obs-bp-${Date.now()}`,
        resource: {
          resourceType: 'Observation',
          status: 'final',
          category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'vital-signs' }] }],
          code: { coding: [{ system: 'http://loinc.org', code: '85354-9', display: 'Blood pressure panel with all children optional' }] },
          subject: { reference: patientRef },
          encounter: { reference: encounterRef },
          effectiveDateTime: isoTime,
          component: [
            ...(v.bpSystolic !== undefined ? [{
              code: { coding: [{ system: 'http://loinc.org', code: '8480-6', display: 'Systolic blood pressure' }] },
              valueQuantity: { value: v.bpSystolic, unit: 'mmHg', system: 'http://unitsofmeasure.org', code: 'mm[Hg]' },
            }] : []),
            ...(v.bpDiastolic !== undefined ? [{
              code: { coding: [{ system: 'http://loinc.org', code: '8462-4', display: 'Diastolic blood pressure' }] },
              valueQuantity: { value: v.bpDiastolic, unit: 'mmHg', system: 'http://unitsofmeasure.org', code: 'mm[Hg]' },
            }] : []),
          ],
        },
      });
    }
  }

  // 4. Condition / Red-Flag Finding Resource
  entries.push({
    fullUrl: `urn:uuid:cond-triage-${Date.now()}`,
    resource: {
      resourceType: 'Condition',
      id: `cond-${data.caseId.toLowerCase()}`,
      clinicalStatus: {
        coding: [{ system: 'http://terminology.hl7.org/CodeSystem/condition-clinical', code: 'active' }],
      },
      verificationStatus: {
        coding: [{ system: 'http://terminology.hl7.org/CodeSystem/condition-ver-status', code: 'provisional' }],
      },
      category: [
        {
          coding: [{ system: 'http://terminology.hl7.org/CodeSystem/condition-category', code: 'encounter-diagnosis' }],
        },
      ],
      severity: {
        text: data.isRedFlag ? 'Critical Emergency / Immediate Red-Flag' : data.triageLevel,
      },
      code: {
        text: data.chiefComplaint,
      },
      subject: { reference: patientRef },
      encounter: { reference: encounterRef },
      recordedDate: isoTime,
      note: [
        {
          text: data.redFlagReason || data.clinicalSummary,
        },
      ],
    },
  });

  return {
    resourceType: 'Bundle',
    id: `bundle-${data.caseId.toLowerCase()}`,
    identifier: {
      system: 'https://opinionbridge.health/fhir/triage-bundles',
      value: bundleId,
    },
    type: 'collection',
    timestamp: isoTime,
    meta: {
      tag: [
        { system: 'https://opinionbridge.health/security', code: 'ZERO_PHI_VALIDATED', display: 'Client-Side De-Identified' },
      ],
    },
    entry: entries,
  };
}
