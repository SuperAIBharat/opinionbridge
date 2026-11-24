/**
 * Plain-Language Medical Glossary ("Jargon Buster")
 * 
 * Translates complex, intimidating clinical terms from consultation notes
 * into simple, patient-friendly definitions and practical questions to ask.
 */

export interface GlossaryTerm {
  term: string;
  simpleDefinition: string;
  category: 'Cardiology' | 'Medications' | 'Symptoms' | 'General Clinical';
  doctorTip: string;
  aliases?: string[];
}

export const MEDICAL_GLOSSARY: GlossaryTerm[] = [
  {
    term: 'Angina',
    simpleDefinition: 'Chest pain, pressure, squeezing, or discomfort that occurs when part of the heart muscle does not receive enough oxygen-rich blood, often triggered by exertion or stress.',
    category: 'Symptoms',
    doctorTip: 'Ask: "What specific pattern or triggers should I watch for, and when should I seek urgent care?"',
    aliases: ['Angina pectoris', 'Chest pain', 'Ischemic chest pain'],
  },
  {
    term: 'Beta-Blocker',
    simpleDefinition: 'A category of prescription medication (such as Metoprolol, Bisoprolol, Atenolol, or Carvedilol) that slows heart rate and lowers blood pressure, easing workload on the heart.',
    category: 'Medications',
    doctorTip: 'Ask: "What target heart rate are we aiming for, and should I check my pulse before taking each dose?"',
    aliases: ['Beta blocker', 'Beta blockers', 'Metoprolol'],
  },
  {
    term: 'Ejection Fraction (EF)',
    simpleDefinition: 'A percentage measuring how much blood the heart pumps out with each beat. Normal is typically 50% to 70%.',
    category: 'Cardiology',
    doctorTip: 'Ask: "What is my current EF percentage, and what lifestyle or medical steps help improve or stabilize it?"',
    aliases: ['LVEF', 'EF'],
  },
  {
    term: 'ACE Inhibitor',
    simpleDefinition: 'A common blood pressure and heart medication (e.g. Lisinopril, Enalapril) that relaxes blood vessels. Often causes a harmless dry cough in some patients.',
    category: 'Medications',
    doctorTip: 'Ask: "If I develop a dry persistent cough while taking this, should we consider an ARB instead?"',
    aliases: ['Angiotensin-Converting Enzyme Inhibitor'],
  },
  {
    term: 'ARB (Angiotensin Receptor Blocker)',
    simpleDefinition: 'A medication (e.g. Losartan, Valsartan) that lowers blood pressure and protects the heart, often used as an alternative if ACE inhibitors cause a dry cough.',
    category: 'Medications',
    doctorTip: 'Ask: "Why did you choose an ARB over an ACE inhibitor for my specific condition?"',
    aliases: ['Angiotensin II Receptor Blocker', 'Losartan', 'Valsartan'],
  },
  {
    term: 'Lisinopril',
    simpleDefinition: 'A daily prescription medication used to treat high blood pressure and protect the heart after a heart attack or in heart failure.',
    category: 'Medications',
    doctorTip: 'Ask: "What dosage is best for me, and when should we re-check my kidney function and potassium levels?"',
  },
  {
    term: 'Losartan',
    simpleDefinition: 'A blood pressure and heart medication that relaxes blood vessels, commonly prescribed when patients cannot tolerate ACE inhibitors.',
    category: 'Medications',
    doctorTip: 'Ask: "How does Losartan compare to my previous medication in protecting my heart long-term?"',
  },
  {
    term: 'Diaphoresis',
    simpleDefinition: 'Unusual, excessive sweating that is not caused by heat or exercise. Often associated with nausea or acute stress on the heart.',
    category: 'Symptoms',
    doctorTip: 'Ask: "Is my sudden cold sweating a sign of an urgent heart issue that requires emergency care?"',
    aliases: ['Profuse sweating', 'Cold sweats'],
  },
  {
    term: 'Dyspnea',
    simpleDefinition: 'The medical term for shortness of breath or difficulty catching your breath.',
    category: 'Symptoms',
    doctorTip: 'Ask: "Does my shortness of breath occur mostly when lying down, walking, or at rest?"',
    aliases: ['Shortness of breath', 'Breathlessness'],
  },
  {
    term: 'Orthopnea',
    simpleDefinition: 'Shortness of breath that occurs when lying flat on your back, which improves upon sitting or standing up (often needing 2+ pillows to sleep).',
    category: 'Symptoms',
    doctorTip: 'Ask: "Could my trouble breathing when lying flat be a sign of fluid buildup around the lungs?"',
  },
  {
    term: 'Edema',
    simpleDefinition: 'Swelling caused by excess fluid trapped in your body\'s tissues, most commonly in the feet, ankles, and lower legs.',
    category: 'Symptoms',
    doctorTip: 'Ask: "What is causing the swelling in my ankles, and should I weigh myself daily to check for water retention?"',
    aliases: ['Peripheral edema', 'Swelling'],
  },
  {
    term: 'Troponin',
    simpleDefinition: 'A protein released into the bloodstream only when heart muscle cells are damaged or under severe stress. Used in blood tests to detect heart attacks.',
    category: 'Cardiology',
    doctorTip: 'Ask: "Were my troponin blood levels normal, elevated, or borderline?"',
  },
  {
    term: 'Echocardiogram',
    simpleDefinition: 'A painless ultrasound scan of the heart that uses sound waves to create moving pictures of the heart valves and pumping chambers.',
    category: 'Cardiology',
    doctorTip: 'Ask: "Did my echo show any valve leaks or changes in the thickness of my heart walls?"',
    aliases: ['Echo', 'TTE'],
  },
  {
    term: 'Ischemia',
    simpleDefinition: 'A condition where blood flow (and oxygen) to an organ or tissue is restricted or reduced, often due to narrowed arteries.',
    category: 'Cardiology',
    doctorTip: 'Ask: "Do my test results show active ischemia, and what activities are safe for me right now?"',
    aliases: ['Myocardial ischemia'],
  },
  {
    term: 'Etiology',
    simpleDefinition: 'The underlying medical cause or origin of a disease or symptom.',
    category: 'General Clinical',
    doctorTip: 'Ask: "What is the primary etiology of my symptoms according to your assessment?"',
    aliases: ['Cause', 'Origin'],
  },
  {
    term: 'Prognosis',
    simpleDefinition: 'The likely outcome or expected course of a medical condition over time.',
    category: 'General Clinical',
    doctorTip: 'Ask: "What is the expected long-term prognosis if I follow this treatment plan?"',
  },
  {
    term: 'Titration',
    simpleDefinition: 'Gradually adjusting the dose of a medication up or down to find the safest, most effective amount for your body.',
    category: 'Medications',
    doctorTip: 'Ask: "How often will we titrate this dose, and what symptoms should I monitor during changes?"',
  },
  {
    term: 'Contraindication',
    simpleDefinition: 'A specific situation or condition where a drug, surgery, or test should NOT be used because it may harm the patient.',
    category: 'General Clinical',
    doctorTip: 'Ask: "Are there any medications or over-the-counter supplements that are contraindicated with my plan?"',
  },
  {
    term: 'Benign',
    simpleDefinition: 'Not cancerous, harmful, or progressive. It refers to a condition or growth that does not spread.',
    category: 'General Clinical',
    doctorTip: 'Ask: "Does benign mean we don\'t need any further follow-up or should we re-check it in the future?"',
  },
  {
    term: 'Arrhythmia',
    simpleDefinition: 'An irregular, too fast, or too slow heartbeat caused by a glitch in the heart\'s electrical system.',
    category: 'Cardiology',
    doctorTip: 'Ask: "What type of arrhythmia do I have, and does it increase my risk for blood clots or stroke?"',
    aliases: ['Palpitations', 'Atrial fibrillation'],
  },
  {
    term: 'Hypoxia',
    simpleDefinition: 'A dangerously low level of oxygen in the body\'s tissues or blood (usually when oxygen saturation drops below 90%).',
    category: 'Symptoms',
    doctorTip: 'Ask: "What should my target oxygen saturation reading be on a home pulse oximeter?"',
  },
  {
    term: 'Hypertension',
    simpleDefinition: 'Chronic high blood pressure. Left untreated, it puts extra strain on blood vessels and the heart.',
    category: 'Cardiology',
    doctorTip: 'Ask: "What is my target resting blood pressure reading at home?"',
    aliases: ['High blood pressure'],
  },
];

/**
 * Finds a matching glossary term from user text (case-insensitive)
 */
export function findGlossaryTerm(word: string): GlossaryTerm | undefined {
  const clean = word.toLowerCase().trim();
  return MEDICAL_GLOSSARY.find(
    (g) =>
      g.term.toLowerCase() === clean ||
      g.aliases?.some((a) => a.toLowerCase() === clean)
  );
}
