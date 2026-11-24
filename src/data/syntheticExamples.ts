/**
 * Synthetic clinical consultation notes for demonstrations, fixtures, and tests.
 * All clinical names, scenarios, and dates are completely fictional and synthetic.
 */

export const SYNTHETIC_NOTE_A = `DATE OF CONSULTATION: 2026-10-12
PATIENT: Synthetic Patient #402
CLINICIAN: Dr. Eleanor Vance, MD (Cardiology)

REASON FOR VISIT:
Evaluation of recurring exertional chest tightness and dyspnea over the past 4 weeks.

HISTORY OF PRESENT ILLNESS:
The patient is a 58-year-old individual reporting intermittent retrosternal pressure occurring primarily with uphill walking, relieved within 5 minutes of rest. No syncope, diaphoresis, or radiation to jaw/arm. 

PHYSICAL EXAMINATION:
Heart rate 74 bpm, regular rhythm. Blood pressure 138/84 mmHg. 
S1 and S2 normal, no murmurs, rubs, or gallops. Lungs clear to auscultation bilaterally. No peripheral edema.

ASSESSMENT & IMPRESSION:
1. Stable angina pectoris, suspected atherosclerotic coronary artery disease (low-to-intermediate pre-test probability).
2. Stage 1 essential hypertension, currently borderline controlled.

MANAGEMENT PLAN:
1. Initiate Metoprolol succinate 25 mg orally once daily.
2. Prescribe sublingual Nitroglycerin 0.4 mg PRN for acute chest discomfort.
3. Order outpatient Exercise Treadmill Stress Echocardiogram within 2 weeks.
4. Dietary modification: low-sodium Mediterranean diet.
5. Return to clinic in 4 weeks with symptom and blood pressure log.`;

export const SYNTHETIC_NOTE_B = `DATE OF CONSULTATION: 2026-11-04
PATIENT: Synthetic Patient #402
CLINICIAN: Dr. Marcus Reed, MD (Cardiology Second Opinion)

REASON FOR CONSULTATION:
Second opinion evaluation for intermittent chest tightness and assessment of medication strategy.

CLINICAL EVALUATION:
Patient seen 3 weeks following initial cardiology evaluation. Has been taking Metoprolol succinate 25 mg daily with mild fatigue. Reports two episodes of chest pressure during brisk walking since last appointment; did not use nitroglycerin.

PHYSICAL EXAMINATION:
Resting heart rate 62 bpm, regular. Blood pressure 126/78 mmHg.
Cardiovascular exam: Normal S1/S2, trace bilateral ankle edema noted. Lungs clear.

ASSESSMENT:
1. Angina pectoris: Symptoms appear exertional and typical for myocardial ischemia.
2. Metoprolol response: Heart rate well controlled, but patient notes exercise limitation.

MANAGEMENT RECOMMENDATIONS:
1. Switch beta-blocker: Discontinue Metoprolol succinate; transition to Amlodipine 5 mg orally once daily to reduce fatigue and provide calcium channel vasodilation.
2. Diagnostic strategy: Recommend Coronary Computed Tomography Angiography (CCTA) rather than exercise treadmill stress test to directly visualize plaque morphology and luminal stenosis.
3. Sublingual Nitroglycerin 0.4 mg PRN maintained for acute episodes.
4. Follow-up post-CCTA in 3 weeks.`;

export const SYNTHETIC_STATEMENTS_A = [
  {
    id: 'stmt-A-1',
    noteId: 'A' as const,
    topic: 'Diagnosis / Assessment',
    clinicalConcept: 'angina_assessment',
    exactQuote: 'Stable angina pectoris, suspected atherosclerotic coronary artery disease',
    dateText: '2026-10-12',
    certaintyText: 'suspected (low-to-intermediate pre-test probability)',
    reviewStatus: 'confirmed' as const,
  },
  {
    id: 'stmt-A-2',
    noteId: 'A' as const,
    topic: 'Medication Plan - Beta Blocker',
    clinicalConcept: 'medication_cardiac',
    exactQuote: 'Initiate Metoprolol succinate 25 mg orally once daily.',
    dateText: '2026-10-12',
    certaintyText: 'confirmed initiation',
    reviewStatus: 'confirmed' as const,
  },
  {
    id: 'stmt-A-3',
    noteId: 'A' as const,
    topic: 'Medication Plan - PRN Relief',
    clinicalConcept: 'medication_prn',
    exactQuote: 'Prescribe sublingual Nitroglycerin 0.4 mg PRN for acute chest discomfort.',
    dateText: '2026-10-12',
    certaintyText: 'confirmed',
    reviewStatus: 'confirmed' as const,
  },
  {
    id: 'stmt-A-4',
    noteId: 'A' as const,
    topic: 'Diagnostic Testing Strategy',
    clinicalConcept: 'diagnostic_strategy',
    exactQuote: 'Order outpatient Exercise Treadmill Stress Echocardiogram within 2 weeks.',
    dateText: '2026-10-12',
    certaintyText: 'ordered',
    reviewStatus: 'confirmed' as const,
  },
  {
    id: 'stmt-A-5',
    noteId: 'A' as const,
    topic: 'Physical Exam Finding - Edema',
    clinicalConcept: 'peripheral_edema',
    exactQuote: 'No peripheral edema.',
    dateText: '2026-10-12',
    certaintyText: 'confirmed absence',
    reviewStatus: 'confirmed' as const,
  },
];

export const SYNTHETIC_STATEMENTS_B = [
  {
    id: 'stmt-B-1',
    noteId: 'B' as const,
    topic: 'Diagnosis / Assessment',
    clinicalConcept: 'angina_assessment',
    exactQuote: 'Symptoms appear exertional and typical for myocardial ischemia.',
    dateText: '2026-11-04',
    certaintyText: 'typical',
    reviewStatus: 'confirmed' as const,
  },
  {
    id: 'stmt-B-2',
    noteId: 'B' as const,
    topic: 'Medication Plan - Beta Blocker',
    clinicalConcept: 'medication_cardiac',
    exactQuote: 'Discontinue Metoprolol succinate; transition to Amlodipine 5 mg orally once daily',
    dateText: '2026-11-04',
    certaintyText: 'recommended switch',
    reviewStatus: 'confirmed' as const,
  },
  {
    id: 'stmt-B-3',
    noteId: 'B' as const,
    topic: 'Medication Plan - PRN Relief',
    clinicalConcept: 'medication_prn',
    exactQuote: 'Sublingual Nitroglycerin 0.4 mg PRN maintained for acute episodes.',
    dateText: '2026-11-04',
    certaintyText: 'maintained',
    reviewStatus: 'confirmed' as const,
  },
  {
    id: 'stmt-B-4',
    noteId: 'B' as const,
    topic: 'Diagnostic Testing Strategy',
    clinicalConcept: 'diagnostic_strategy',
    exactQuote: 'Recommend Coronary Computed Tomography Angiography (CCTA) rather than exercise treadmill stress test',
    dateText: '2026-11-04',
    certaintyText: 'recommended direct visualization',
    reviewStatus: 'confirmed' as const,
  },
  {
    id: 'stmt-B-5',
    noteId: 'B' as const,
    topic: 'Physical Exam Finding - Edema',
    clinicalConcept: 'peripheral_edema',
    exactQuote: 'trace bilateral ankle edema noted.',
    dateText: '2026-11-04',
    certaintyText: 'noted',
    reviewStatus: 'confirmed' as const,
  },
];
