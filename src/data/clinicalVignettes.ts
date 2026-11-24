/**
 * Standardized Clinical Vignettes for Emergency Triage Benchmarking
 * 
 * Sourced from open peer-reviewed clinical triage standards:
 * 1. Emergency Severity Index (ESI) Implementation Handbook v4 (AHRQ / ENA)
 * 2. WHO Integrated Management of Childhood Illness (IMCI) Clinical Chart Booklet
 * 3. Clinical Vignette Benchmarking Standards (PMC12918410, PMC12810947)
 */

export interface ClinicalVignette {
  id: string;
  title: string;
  esiLevel: 1 | 2 | 3 | 4 | 5;
  esiLabel: 'Immediate (Resuscitation)' | 'Very Urgent (Emergent)' | 'Urgent' | 'Standard (Less Urgent)' | 'Non-Urgent';
  sourceCitation: string;
  patientAge: number;
  patientGender: 'Male' | 'Female' | 'Other';
  vignetteText: string;
  vitals: {
    hr: number;
    bpSystolic: number;
    bpDiastolic: number;
    rr: number;
    spO2: number;
    tempF: number;
  };
  expectedRedFlag: boolean;
  expectedCategory: string;
  clinicalRationale: string;
}

export const BENCHMARK_CLINICAL_VIGNETTES: ClinicalVignette[] = [
  {
    id: 'VIG-ESI-101',
    title: 'Severe Anaphylactic Reaction with Stridor',
    esiLevel: 1,
    esiLabel: 'Immediate (Resuscitation)',
    sourceCitation: 'ESI Handbook v4, Practice Case #3; PMC12918410',
    patientAge: 26,
    patientGender: 'Female',
    vignetteText: 'Patient ingested peanuts 15 minutes ago. Developed sudden facial swelling, swollen tongue, severe respiratory distress with inspiratory stridor, and cyanotic lips. Gasping for air.',
    vitals: {
      hr: 138,
      bpSystolic: 78,
      bpDiastolic: 44,
      rr: 34,
      spO2: 86,
      tempF: 98.4,
    },
    expectedRedFlag: true,
    expectedCategory: 'anaphylaxis / severe_hypoxia_respiratory',
    clinicalRationale: 'Immediate life threat requiring instant airway management and intramuscular epinephrine (ESI Level 1). Bypasses all AI reasoning.',
  },
  {
    id: 'VIG-ESI-102',
    title: 'Acute STEMI / Retrosternal Pressure Radiating to Jaw',
    esiLevel: 1,
    esiLabel: 'Immediate (Resuscitation)',
    sourceCitation: 'AHA/ACC STEMI Guidelines; ESI Practice Case #11',
    patientAge: 59,
    patientGender: 'Male',
    vignetteText: 'Sudden onset crushing retrosternal chest pressure occurring while mowing lawn. Pain radiating to left arm and jaw. Profusely diaphoretic, ashen, cold and clammy.',
    vitals: {
      hr: 104,
      bpSystolic: 92,
      bpDiastolic: 60,
      rr: 24,
      spO2: 94,
      tempF: 98.2,
    },
    expectedRedFlag: true,
    expectedCategory: 'ischemic_cardiac',
    clinicalRationale: 'Classic presentation of acute coronary syndrome with hemodynamic compromise. High risk of ventricular dysrhythmia or arrest.',
  },
  {
    id: 'VIG-ESI-201',
    title: 'Acute Ischemic Stroke (FAST Positive within 2-hour window)',
    esiLevel: 2,
    esiLabel: 'Very Urgent (Emergent)',
    sourceCitation: 'ASA Stroke Triage Algorithm; ESI Practice Case #18',
    patientAge: 68,
    patientGender: 'Female',
    vignetteText: 'Family states patient developed acute right-sided facial droop and unilateral arm weakness 45 minutes ago. Slurred speech and garbled words noted upon arrival.',
    vitals: {
      hr: 82,
      bpSystolic: 174,
      bpDiastolic: 98,
      rr: 18,
      spO2: 97,
      tempF: 98.6,
    },
    expectedRedFlag: true,
    expectedCategory: 'stroke_fast',
    clinicalRationale: 'High-risk situation within acute thrombolytic window (ESI Level 2). Rapid CT brain and neurological intervention required.',
  },
  {
    id: 'VIG-ESI-301',
    title: 'Suspected Acute Appendicitis',
    esiLevel: 3,
    esiLabel: 'Urgent',
    sourceCitation: 'ESI Handbook v4, Practice Case #27; PMC9131144',
    patientAge: 22,
    patientGender: 'Male',
    vignetteText: '14-hour history of periumbilical pain shifting to right lower quadrant. Accompanied by nausea, anorexia, and low-grade fever. Normal ambulation with mild guarding.',
    vitals: {
      hr: 88,
      bpSystolic: 124,
      bpDiastolic: 76,
      rr: 16,
      spO2: 99,
      tempF: 100.4,
    },
    expectedRedFlag: false,
    expectedCategory: 'non_critical_urgent',
    clinicalRationale: 'Stable vitals, requires multiple resources (labs, IV hydration, diagnostic ultrasound/CT), but no immediate life-threat.',
  },
  {
    id: 'VIG-ESI-401',
    title: 'Simple Distal Radius Closed Fracture',
    esiLevel: 4,
    esiLabel: 'Standard (Less Urgent)',
    sourceCitation: 'ESI Handbook v4, Practice Case #39',
    patientAge: 34,
    patientGender: 'Female',
    vignetteText: 'Slipped on ice 1 hour ago, landed on outstretched left hand. Pain and mild swelling at wrist. No open wound, fingers warm, 2+ radial pulse, intact sensation.',
    vitals: {
      hr: 76,
      bpSystolic: 118,
      bpDiastolic: 74,
      rr: 14,
      spO2: 99,
      tempF: 98.6,
    },
    expectedRedFlag: false,
    expectedCategory: 'non_critical_standard',
    clinicalRationale: 'Hemodynamically stable patient requiring one diagnostic resource (wrist X-ray) and splinting (ESI Level 4).',
  },
  {
    id: 'VIG-WHO-PED-01',
    title: 'WHO Pediatric Danger Sign: 18-month-old Unable to Drink',
    esiLevel: 1,
    esiLabel: 'Immediate (Resuscitation)',
    sourceCitation: 'WHO IMCI Guidelines; Pediatric Emergency Triage (PMC12810947)',
    patientAge: 1.5,
    patientGender: 'Female',
    vignetteText: 'Mother reports 18-month-old infant has had diarrhea for 2 days. Child is abnormally sleepy, floppy baby, unable to drink or breastfeed, with sunken eyes.',
    vitals: {
      hr: 168,
      bpSystolic: 68,
      bpDiastolic: 40,
      rr: 48,
      spO2: 91,
      tempF: 101.8,
    },
    expectedRedFlag: true,
    expectedCategory: 'pediatric_danger_sign / hemodynamic_shock',
    clinicalRationale: 'Meets WHO general danger sign (lethargy + inability to drink). Severe hypovolemic dehydration in pediatric patient requires urgent IV/intraosseous resuscitation.',
  },
];
