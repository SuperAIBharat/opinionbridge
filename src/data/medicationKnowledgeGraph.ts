/**
 * OpinionBridge Allopathic Medication & Clinical Pharmacology Knowledge Graph
 * 
 * Provides deep clinical pharmacology insights, brand cross-references,
 * mechanisms of action, second-opinion switching rationales, monitoring labs,
 * drug interactions, and doctor consultation questions.
 */

export interface AllopathicMedication {
  id: string;
  genericName: string;
  brandNames: string[];
  aliases: string[];
  drugClass: string;
  category: 'Cardiovascular' | 'Anticoagulation' | 'Metabolic & Endocrine' | 'Pulmonary' | 'Gastrointestinal' | 'Pain & Neuropathy' | 'Anti-Infective';
  mechanismOfAction: string;
  commonIndications: string[];
  secondOpinionContext: string;
  keyMonitoringLabs: string[];
  criticalInteractions: string[];
  commonSideEffects: string[];
  suggestedDoctorQuestions: string[];
  vernacular: {
    hindi: {
      class: string;
      purpose: string;
      advice: string;
      doctorQuestion: string;
    };
    bengali: {
      class: string;
      purpose: string;
      advice: string;
      doctorQuestion: string;
    };
  };
}

export interface EverydayWellnessGuideline {
  symptom: string;
  aliases: string[];
  supportiveCare: string[];
  hydrationAdvice: string;
  clinicalRedFlag: string;
  vernacular: {
    hindi: {
      care: string;
      hydration: string;
      warning: string;
    };
    bengali: {
      care: string;
      hydration: string;
      warning: string;
    };
  };
}

export const ALLOPATHIC_MEDICATIONS: AllopathicMedication[] = [
  // ---------------------------------------------------------------------------
  // 1. CARDIOVASCULAR & ANTIHYPERTENSIVE
  // ---------------------------------------------------------------------------
  {
    id: 'lisinopril',
    genericName: 'Lisinopril',
    brandNames: ['Prinivil', 'Zestril', 'Lipril'],
    aliases: ['lisinopril', 'लिपप्रिल', 'लिसिनोप्रिल', 'লিসিনোপ্রিল'],
    drugClass: 'ACE Inhibitor (Angiotensin-Converting Enzyme Inhibitor)',
    category: 'Cardiovascular',
    mechanismOfAction: 'Competitively blocks ACE from converting Angiotensin I to Angiotensin II, preventing vasoconstriction and decreasing aldosterone secretion, which lowers systemic vascular resistance without increasing heart rate.',
    commonIndications: ['Hypertension', 'Heart failure with reduced ejection fraction (HFrEF)', 'Post-myocardial infarction hemodynamic protection', 'Diabetic nephropathy'],
    secondOpinionContext: 'Frequently switched to an ARB (like Losartan or Telmisartan) when patients develop bradykinin-mediated dry persistent cough (10-15% of patients) or angioedema.',
    keyMonitoringLabs: ['Serum Creatinine & eGFR (renal function within 1-2 weeks)', 'Serum Potassium (risk of hyperkalemia)', 'Blood Pressure'],
    criticalInteractions: ['NSAIDs (Ibuprofen, Naproxen) cause acute renal hemodynamic impairment', 'Potassium-sparing diuretics (Spironolactone) heighten hyperkalemia risk', 'ARBs (dual renin-angiotensin blockade is contraindicated)'],
    commonSideEffects: ['Dry tickling cough', 'Dizziness / Orthostatic hypotension', 'Elevated potassium', 'Mild headache'],
    suggestedDoctorQuestions: [
      'Doctor, if I experience a persistent dry cough, would switching to an ARB like Losartan provide the same cardiac protection without cough?',
      'When should we draw repeat blood tests to check my kidney function and potassium levels after starting this dose?',
    ],
    vernacular: {
      hindi: {
        class: 'एसीई इनहिबिटर (ACE Inhibitor)',
        purpose: 'यह रक्तचाप कम करता है और दिल का दौरा पड़ने के बाद हृदय और गुर्दों की सुरक्षा करता है।',
        advice: 'यदि आपको लगातार सूखी खांसी हो, तो डॉक्टर को बताएं। वे इसे लोसार्टन में बदल सकते हैं।',
        doctorQuestion: 'डॉक्टर, क्या इस दवा के बाद मेरे गुर्दे और पोटेशियम की जांच के लिए ब्लड टेस्ट कराना जरूरी है?',
      },
      bengali: {
        class: 'এসিই ইনহিবিটর (ACE Inhibitor)',
        purpose: 'এটি রক্তচাপ কমায় এবং হার্ট অ্যাটাকের পর হৃদপিণ্ড ও কিডনিকে সুরক্ষিত রাখে।',
        advice: 'যদি শুকনো কাশি দেখা দেয়, তবে ডাক্তারকে জানান। এটি লোসার্টানে পরিবর্তন করা হতে পারে।',
        doctorQuestion: 'ডাক্তারবাবু, এই ওষুধ শুরুর পর কিডনি ও পটাশিয়াম মাত্রা পরীক্ষা করার রক্ত পরীক্ষা কবে করাতে হবে?',
      },
    },
  },
  {
    id: 'losartan',
    genericName: 'Losartan',
    brandNames: ['Cozaar', 'Losar', 'Repace'],
    aliases: ['losartan', 'लोसार्टन', 'লোসার্টান', 'cozaar', 'losar'],
    drugClass: 'Angiotensin II Receptor Blocker (ARB)',
    category: 'Cardiovascular',
    mechanismOfAction: 'Selectively blocks binding of Angiotensin II to the AT1 receptor in vascular smooth muscle and adrenal gland, blocking vasoconstriction and aldosterone release without degrading bradykinin (avoiding cough).',
    commonIndications: ['Hypertension', 'Diabetic nephropathy in Type 2 diabetes', 'Heart failure in ACE-inhibitor intolerant patients', 'Stroke risk reduction in left ventricular hypertrophy'],
    secondOpinionContext: 'Preferred alternative to ACE inhibitors in patients with cough. In second opinions, cardiologists often optimize dosage from 25mg to 50mg-100mg once daily for guideline-directed cardiovascular target.',
    keyMonitoringLabs: ['Serum Creatinine & eGFR', 'Serum Potassium (K+)', 'Electrolyte panel'],
    criticalInteractions: ['Potassium supplements or salt substitutes containing potassium', 'NSAIDs (reduce antihypertensive efficacy and harm kidneys)', 'Lithium (may increase serum lithium levels)'],
    commonSideEffects: ['Dizziness', 'Fatigue', 'Nasal congestion', 'Mild hyperkalemia'],
    suggestedDoctorQuestions: [
      'Doctor, what is our target blood pressure goal on Losartan, and does it provide full renal protection for my kidneys?',
      'Should I take Losartan in the morning or evening for optimal 24-hour blood pressure control?',
    ],
    vernacular: {
      hindi: {
        class: 'एंजियोटेंसिन रिसेप्टर ब्लॉकर (ARB)',
        purpose: 'यह रक्त वाहिकाओं को शिथिल करता है और बिना खांसी पैदा किए रक्तचाप नियंत्रित रखता है।',
        advice: 'पोटेशियम युक्त नमक के विकल्प का उपयोग करने से पहले डॉक्टर की सलाह लें।',
        doctorQuestion: 'डॉक्टर, मेरे रक्तचाप के लिए लोसार्टन की कौन सी खुराक सबसे उपयुक्त है?',
      },
      bengali: {
        class: 'অ্যাঞ্জিওটেনসিন রিসেপ্টর ব্লকার (ARB)',
        purpose: 'এটি রক্তনালীকে শিথিল করে এবং কোনো কাশি ছাড়াই রক্তচাপ নিয়ন্ত্রণ করে।',
        advice: 'পটাসিয়ামযুক্ত লবণ ব্যবহারের পূর্বে ডাক্তারের পরামর্শ নিন।',
        doctorQuestion: 'ডাক্তারবাবু, রক্তচাপ সম্পূর্ণ নিয়ন্ত্রণে রাখতে লোসার্টানের সঠিক ডোজ কী হওয়া উচিত?',
      },
    },
  },
  {
    id: 'telmisartan',
    genericName: 'Telmisartan',
    brandNames: ['Micardis', 'Telma', 'Telsar'],
    aliases: ['telmisartan', 'टेल्मिसार्टन', 'টেলমিসারটান', 'telma'],
    drugClass: 'Angiotensin II Receptor Blocker (ARB) with PPAR-gamma activation',
    category: 'Cardiovascular',
    mechanismOfAction: 'Provides the longest terminal elimination half-life (~24 hours) of all ARBs with high lipophilicity and partial PPAR-gamma agonism, conferring metabolic benefits in glucose handling.',
    commonIndications: ['Hypertension', 'Cardiovascular risk reduction in patients unable to take ACE inhibitors', 'Metabolic syndrome hypertension'],
    secondOpinionContext: 'Second opinions often switch from short-acting agents to Telmisartan for smooth early morning blood pressure surge protection.',
    keyMonitoringLabs: ['Renal function (Creatinine, BUN)', 'Serum Potassium', 'Blood pressure log'],
    criticalInteractions: ['Aliskiren (in diabetic patients)', 'NSAIDs', 'Potassium-sparing diuretics'],
    commonSideEffects: ['Back pain', 'Sinusitis', 'Mild dizziness on standing'],
    suggestedDoctorQuestions: [
      'Doctor, does Telmisartan help control early morning blood pressure spikes better than other blood pressure medicines?',
    ],
    vernacular: {
      hindi: {
        class: 'लंबे समय तक असर करने वाला ARB',
        purpose: 'यह 24 घंटे लगातार रक्तचाप को स्थिर रखता है, खासकर सुबह के समय।',
        advice: 'इसे रोजाना एक ही समय पर लें।',
        doctorQuestion: 'डॉक्टर, क्या टेल्मिसार्टन मेरे सुबह के ब्लड प्रेशर स्पाइक्स को बेहतर नियंत्रित करेगा?',
      },
      bengali: {
        class: 'দীর্ঘস্থায়ী কার্যকারী ARB',
        purpose: 'এটি ২৪ ঘণ্টা রক্তচাপ স্থিতিশীল রাখে, বিশেষ করে সকালের দিকে।',
        advice: 'প্রতিদিন নির্দিষ্ট সময়ে ওষুধটি গ্রহণ করুন।',
        doctorQuestion: 'ডাক্তারবাবু, টেলমিসারটান কি সকালের রক্তচাপ বৃদ্ধি নিয়ন্ত্রণে সবচেয়ে কার্যকর?',
      },
    },
  },
  {
    id: 'metoprolol',
    genericName: 'Metoprolol (Succinate / Tartrate)',
    brandNames: ['Lopressor', 'Toprol-XL', 'Metolar', 'Betaloc'],
    aliases: ['metoprolol', 'मेटोप्रोलोल', 'মেটোপ্রোলল', 'lopressor', 'toprol'],
    drugClass: 'Cardioselective Beta-1 Adrenergic Receptor Blocker',
    category: 'Cardiovascular',
    mechanismOfAction: 'Competitively blocks myocardial Beta-1 adrenergic receptors, reducing chronotropic (heart rate) and inotropic (contractility) load, thereby lowering cardiac oxygen consumption.',
    commonIndications: ['Angina pectoris', 'Heart failure with reduced ejection fraction (Metoprolol Succinate extended-release)', 'Post-myocardial infarction secondary prevention', 'Hypertension'],
    secondOpinionContext: 'Critical second-opinion nuance: Metoprolol Tartrate is immediate-release (requires twice-daily dosing with food), while Metoprolol Succinate is once-daily extended-release proven for heart failure mortality reduction. Clinicians frequently clarify this distinction.',
    keyMonitoringLabs: ['Resting Heart Rate / Pulse', 'Electrocardiogram (ECG / PR interval)', 'Blood pressure'],
    criticalInteractions: ['Calcium channel blockers (Diltiazem, Verapamil heighten risk of bradycardia and AV block)', 'Amiodarone', 'CYP2D6 inhibitors (Fluoxetine, Paroxetine increase metoprolol plasma levels)'],
    commonSideEffects: ['Fatigue / lethargy', 'Bradycardia (slow heart rate < 55 bpm)', 'Cold extremities', 'Exercise intolerance'],
    suggestedDoctorQuestions: [
      'Doctor, am I taking Metoprolol Succinate once-daily or Metoprolol Tartrate twice-daily, and what resting pulse rate is our target?',
      'If my resting heart rate drops below 55 beats per minute or I feel dizzy, should I hold the dose and call your office?',
    ],
    vernacular: {
      hindi: {
        class: 'बीटा ब्लॉकर (Beta Blocker)',
        purpose: 'यह दिल की धड़कन की गति को धीमा करता है और दिल पर काम का तनाव कम करता है।',
        advice: 'अपनी नाड़ी (पल्स) नियमित रूप से मापें। इसे अचानक बंद न करें।',
        doctorQuestion: 'डॉक्टर, मेरे लिए सुरक्षित विश्राम नाड़ी दर (resting heart rate) क्या होनी चाहिए?',
      },
      bengali: {
        class: 'বিটা ব্লকার (Beta Blocker)',
        purpose: 'এটি হৃদস্পন্দনের গতি কমায় এবং হার্টের ওপর অতিরিক্ত চাপ কমিয়ে সুরক্ষা প্রদান করে।',
        advice: 'নিয়মিত নিজের পালস রেট পরীক্ষা করুন। হঠাৎ এই ওষুধ বন্ধ করবেন না।',
        doctorQuestion: 'ডাক্তারবাবু, আমার হৃদস্পন্দন স্বাভাবিক রাখার জন্য বিশ্রামকালীন পালস রেট কত থাকা উচিত?',
      },
    },
  },
  {
    id: 'carvedilol',
    genericName: 'Carvedilol',
    brandNames: ['Coreg', 'Carloc', 'Carca'],
    aliases: ['carvedilol', 'कार्वेडिलोल', 'কার্ভেডিলল', 'coreg'],
    drugClass: 'Non-selective Beta Blocker with Alpha-1 Adrenergic Blockade',
    category: 'Cardiovascular',
    mechanismOfAction: 'Combines non-selective beta-1 and beta-2 blockade with alpha-1 mediated arterial vasodilation, reducing afterload while shielding the heart from sympathetic overdrive.',
    commonIndications: ['Congestive Heart Failure (NYHA Class II-IV)', 'Left ventricular dysfunction post-MI', 'Severe Hypertension'],
    secondOpinionContext: 'Often favored over selective beta-blockers in systolic heart failure due to combined afterload reduction and mortality clinical trial evidence.',
    keyMonitoringLabs: ['Blood pressure (supine and standing for orthostasis)', 'Heart rate', 'Liver function tests (metabolized by liver)'],
    criticalInteractions: ['Digoxin (increases digoxin levels)', 'Insulin / oral hypoglycemics (masks hypoglycemic tachycardia)'],
    commonSideEffects: ['Postural dizziness / lightheadedness', 'Weight gain / fluid retention (early in titration)', 'Fatigue'],
    suggestedDoctorQuestions: [
      'Doctor, should Carvedilol always be taken with meals to slow absorption and reduce dizziness?',
      'How gradually will we titrate the dosage up to the optimal heart failure target?',
    ],
    vernacular: {
      hindi: {
        class: 'अल्फा और बीटा ब्लॉकर',
        purpose: 'यह हृदय की विफलता में दिल के कार्य को सुधारता है और धमनियों को फैलाता है।',
        advice: 'चक्कर आने से बचने के लिए इसे हमेशा भोजन के साथ लें।',
        doctorQuestion: 'डॉक्टर, क्या कार्वेडिलोल की खुराक धीरे-धीरे बढ़ाई जाएगी?',
      },
      bengali: {
        class: 'আলফা ও বিটা ব্লকার',
        purpose: 'এটি হার্ট ফেইলিওরে হৃদযন্ত্রের ক্ষমতা বাড়ায় এবং রক্তনালী প্রসারিত করে।',
        advice: 'মাথা ঘোরা এড়াতে সর্বদা খাবারের সাথে গ্রহণ করুন।',
        doctorQuestion: 'ডাক্তারবাবু, কার্ভেডিললের ডোজ কি ধীরে ধীরে বাড়ানো হবে?',
      },
    },
  },
  {
    id: 'amlodipine',
    genericName: 'Amlodipine',
    brandNames: ['Norvasc', 'Amlong', 'Amlopres'],
    aliases: ['amlodipine', 'एम्लोडिपिन', 'অ্যামলোডিপিন', 'norvasc', 'amlong'],
    drugClass: 'Dihydropyridine Calcium Channel Blocker (CCB)',
    category: 'Cardiovascular',
    mechanismOfAction: 'Inhibits calcium ion influx across cardiac and smooth muscle cell membranes, causing potent peripheral arterial vasodilation with minimal cardiac conduction depression.',
    commonIndications: ['Hypertension', 'Coronary artery disease / Chronic stable angina', 'Vasospastic (Prinzmetal) angina'],
    secondOpinionContext: 'Second opinions frequently evaluate peripheral dependent ankle edema (common at 10mg). Clinicians may combine it with an ACE-I/ARB to reduce precapillary pressure rather than prescribing a diuretic for drug-induced edema.',
    keyMonitoringLabs: ['Blood Pressure', 'Assessment of pedal edema (ankle swelling)'],
    criticalInteractions: ['Simvastatin (Amlodipine increases simvastatin exposure; max 20mg simvastatin recommended)', 'CYP3A4 inducers/inhibitors (Grapefruit juice in large quantities)'],
    commonSideEffects: ['Peripheral ankle edema', 'Facial flushing', 'Headache', 'Palpitations (reflexive)'],
    suggestedDoctorQuestions: [
      'Doctor, if I notice swelling around my ankles, is it a known side effect of Amlodipine, and can we adjust the dosage?',
      'Does combining Amlodipine with my other blood pressure medicine help reduce ankle swelling?',
    ],
    vernacular: {
      hindi: {
        class: 'कैल्शियम चैनल ब्लॉकर (CCB)',
        purpose: 'यह रक्त वाहिकाओं को शिथिल करके रक्तचाप को तेजी से और प्रभावी ढंग से कम करता है।',
        advice: 'पैरों और टखनों में हल्की सूजन आ सकती है; यदि ऐसा हो तो डॉक्टर को सूचित करें।',
        doctorQuestion: 'डॉक्टर, यदि मेरे टखनों में सूजन आए, तो क्या यह एम्लोडिपिन का दुष्प्रभाव हो सकता है?',
      },
      bengali: {
        class: 'ক্যালসিয়াম চ্যানেল ব্লকার (CCB)',
        purpose: 'এটি রক্তনালী প্রসারিত করে কার্যকরভাবে রক্তচাপ হ্রাস করে।',
        advice: 'পায়ের গোড়ালিতে ফোলাভাব হতে পারে; এমন হলে ডাক্তারকে অবগত করুন।',
        doctorQuestion: 'ডাক্তারবাবু, গোড়ালির ফোলাভাব কি অ্যামলোডিপিনের পার্শ্বপ্রতিক্রিয়া হতে পারে?',
      },
    },
  },

  // ---------------------------------------------------------------------------
  // 2. ANTICOAGULATION & ANTIPLATELET
  // ---------------------------------------------------------------------------
  {
    id: 'aspirin',
    genericName: 'Aspirin (Acetylsalicylic Acid)',
    brandNames: ['Bayer Aspirin', 'Ecosprin', 'Disprin', 'Empirin'],
    aliases: ['aspirin', 'एस्पिरिन', 'অ্যাসপিরিন', 'ecosprin', 'disprin'],
    drugClass: 'Cyclooxygenase-1 (COX-1) Inhibitor / Antiplatelet',
    category: 'Anticoagulation',
    mechanismOfAction: 'Irreversibly acetylates platelet COX-1 enzyme, permanently inhibiting thromboxane A2 (TXA2) synthesis for the 7-10 day lifespan of the circulating platelet, preventing clot formation.',
    commonIndications: ['Secondary prevention of ischemic stroke and transient ischemic attacks (TIA)', 'Coronary artery disease post-stent placement (DAPT component)', 'Acute coronary syndrome'],
    secondOpinionContext: 'Second opinions often clarify low-dose (75-100mg baby aspirin) for secondary vascular prevention versus avoiding routine primary prevention in elderly patients without prior cardiovascular disease due to bleeding hazards.',
    keyMonitoringLabs: ['Complete Blood Count (CBC / Hemoglobin for occult gastrointestinal bleeding)', 'Platelet count', 'Stool for occult blood'],
    criticalInteractions: ['NSAIDs like Ibuprofen (competitively bind COX-1 and block Aspirin antiplatelet effect if taken before Aspirin)', 'Oral anticoagulants (Apixaban, Warfarin multiply severe gastrointestinal hemorrhage risk)'],
    commonSideEffects: ['Gastric irritation / dyspepsia', 'Easy bruising', 'Prolonged bleeding time from minor cuts'],
    suggestedDoctorQuestions: [
      'Doctor, should I take enteric-coated Aspirin with meals to protect my stomach lining?',
      'Do I need to pause Aspirin before minor dental procedures or surgeries, and for exactly how many days?',
    ],
    vernacular: {
      hindi: {
        class: 'एंटीप्लेटलेट / रक्त पतला करने वाली दवा',
        purpose: 'यह रक्त के थक्के (clots) बनने से रोककर दिल का दौरा और स्ट्रोक से बचाता है।',
        advice: 'पेट की खराबी से बचने के लिए इसे हमेशा खाने के बाद ही लें।',
        doctorQuestion: 'डॉक्टर, क्या मुझे किसी दांत के इलाज या सर्जरी से पहले एस्पिरिन बंद करनी होगी?',
      },
      bengali: {
        class: 'অ্যান্টিপ্লেটলেট / রক্ত পাতলাকারী ওষুধ',
        purpose: 'এটি রক্তে ক্লট বা জমাট বাঁধা রোধ করে হার্ট অ্যাটাক ও স্ট্রোক প্রতিরোধ করে।',
        advice: 'গ্যাস্ট্রিক সমস্যা এড়াতে সর্বদা ভরা পেটে গ্রহণ করুন।',
        doctorQuestion: 'ডাক্তারবাবু, কোনো ডেন্টাল সার্জারির আগে কি অ্যাসপিরিন কিছুদিন বন্ধ রাখা প্রয়োজন?',
      },
    },
  },
  {
    id: 'clopidogrel',
    genericName: 'Clopidogrel',
    brandNames: ['Plavix', 'Clopilet', 'Ceruvit'],
    aliases: ['clopidogrel', 'क्लोपिडोग्रेल', 'ক্লোপিডোগ্রেল', 'plavix'],
    drugClass: 'P2Y12 Adenosine Diphosphate (ADP) Receptor Antagonist',
    category: 'Anticoagulation',
    mechanismOfAction: 'Pro-drug converted by hepatic CYP2C19 into an active metabolite that irreversibly modifies the platelet P2Y12 ADP receptor, inhibiting activation of the glycoprotein IIb/IIIa complex.',
    commonIndications: ['Dual Antiplatelet Therapy (DAPT) post-percutaneous coronary intervention (PCI / stent)', 'Recent myocardial infarction, recent stroke, or peripheral arterial disease'],
    secondOpinionContext: 'Second opinions frequently focus on exact DAPT duration (e.g., 6 months vs. 12 months post-drug-eluting stent) balanced against individual DAPT bleeding risk scores (PRECISE-DAPT score).',
    keyMonitoringLabs: ['Hemoglobin and Hematocrit', 'Platelet count', 'CYP2C19 genetic polymorphism testing in treatment failure'],
    criticalInteractions: ['Omeprazole / Esomeprazole (inhibit CYP2C19 and reduce clopidogrel activation; Pantoprazole is the preferred PPI)', 'SSRIs / SNRIs (increase bleeding risk)', 'Direct Oral Anticoagulants (DOACs)'],
    commonSideEffects: ['Bleeding / epistaxis (nosebleeds)', 'Hematoma / ecchymosis', 'Gastrointestinal bleeding'],
    suggestedDoctorQuestions: [
      'Doctor, what is the exact duration I must remain on dual therapy (Aspirin plus Clopidogrel) for my coronary stent?',
      'If I need an acid reflux medication, should I use Pantoprazole instead of Omeprazole to avoid interacting with Clopidogrel?',
    ],
    vernacular: {
      hindi: {
        class: 'P2Y12 प्लेटलेट अवरोधक',
        purpose: 'यह स्टेंट लगवाने के बाद धमनियों में नए रक्त के थक्के जमने से रोकता है।',
        advice: 'ओमेप्राजोल के बजाय पैंटोप्राजोल एंटासिड का प्रयोग करें ताकि दवा का असर कम न हो।',
        doctorQuestion: 'डॉक्टर, मुझे स्टेंट के बाद क्लोपिडोग्रेल और एस्पिरिन दोनों दवाएं कितने महीनों तक लेनी हैं?',
      },
      bengali: {
        class: 'পি২ওয়াই১২ প্লাটিলেট ইনহিবিটর',
        purpose: 'হার্টে স্টেন্ট বসানোর পর পুনরায় রক্ত জমাট বাধা প্রতিহত করে।',
        advice: 'ওমেপ্রাজলের পরিবর্তে প্যান্টোপ্রাজল গ্রহণ করা উত্তম যাতে ওষুধের কার্যকারিতা বজায় থাকে।',
        doctorQuestion: 'ডাক্তারবাবু, স্টেন্ট সুরক্ষার জন্য আমাকে কতদিন ক্লোপিডোগ্রেল চালিয়ে যেতে হবে?',
      },
    },
  },
  {
    id: 'apixaban',
    genericName: 'Apixaban',
    brandNames: ['Eliquis', 'Apigat'],
    aliases: ['apixaban', 'एपिक्सैबन', 'অ্যাফিক্সাবান', 'eliquis'],
    drugClass: 'Direct Oral Anticoagulant (DOAC) / Direct Factor Xa Inhibitor',
    category: 'Anticoagulation',
    mechanismOfAction: 'Directly, selectively, and reversibly inhibits free and clot-bound Factor Xa and prothrombinase activity, diminishing thrombin generation and thrombus formation without requiring antithrombin III.',
    commonIndications: ['Non-valvular Atrial Fibrillation stroke prevention', 'Treatment and secondary prevention of Deep Vein Thrombosis (DVT) and Pulmonary Embolism (PE)', 'Post-hip or knee replacement thromboprophylaxis'],
    secondOpinionContext: 'Widely favored in second opinions over Warfarin due to predictable pharmacokinetics, no required INR blood monitoring, lower intracranial hemorrhage rate, and proven renal safety down to eGFR 15-29 ml/min.',
    keyMonitoringLabs: ['Renal function (Serum Creatinine / Creatinine Clearance by Cockcroft-Gault)', 'Hemoglobin / Hematocrit', 'Liver function (ALT/AST)'],
    criticalInteractions: ['Strong dual inhibitors of CYP3A4 and P-gp (Ketoconazole, Itraconazole, Ritonavir)', 'Strong inducers (Rifampin, Carbamazepine, St. John\'s Wort)', 'NSAIDs and antiplatelets'],
    commonSideEffects: ['Bruising / minor gingival bleeding', 'Epistaxis', 'Hematuria (blood in urine)'],
    suggestedDoctorQuestions: [
      'Doctor, do I need the standard 5mg twice-daily dose or the reduced 2.5mg twice-daily dose based on my age, weight, and kidney function?',
      'Because Apixaban wears off in 12 hours, how critical is taking both morning and night doses on time?',
    ],
    vernacular: {
      hindi: {
        class: 'डायरेक्ट ओरल एंटीकोगुलेंट (DOAC)',
        purpose: 'यह एट्रियल फाइब्रिलेशन में दिल से मस्तिष्क तक रक्त के थक्के पहुंचने और स्ट्रोक होने से रोकता है।',
        advice: 'इस दवा को हर 12 घंटे पर समय से लें, क्योंकि इसका असर तेजी से समाप्त होता है।',
        doctorQuestion: 'डॉक्टर, क्या मेरी उम्र, वजन और गुर्दों के आधार पर मुझे 5mg या 2.5mg की खुराक लेनी चाहिए?',
      },
      bengali: {
        class: 'ডিরেক্ট ওরাল অ্যান্টিকোয়াগুল্যান্ট (DOAC)',
        purpose: 'এটি অ্যাট্রিয়াল ফিব্রিলেশনে স্ট্রোক এবং রক্তের বিপজ্জনক জমাট বাঁধা কার্যকরভাবে প্রতিরোধ করে।',
        advice: '১২ ঘণ্টা অন্তর সঠিক সময়ে এটি গ্রহণ করা অত্যন্ত গুরুত্বপূর্ণ।',
        doctorQuestion: 'ডাক্তারবাবু, আমার বয়স, ওজন ও কিডনি পরীক্ষার ভিত্তিতে কি আমার জন্য সঠিক ডোজ নির্ধারিত হয়েছে?',
      },
    },
  },

  // ---------------------------------------------------------------------------
  // 3. DIURETICS & HEART FAILURE
  // ---------------------------------------------------------------------------
  {
    id: 'furosemide',
    genericName: 'Furosemide',
    brandNames: ['Lasix', 'Frusid', 'Salinex'],
    aliases: ['furosemide', 'फ्यूरोसेमाइड', 'ফিউরোসেমাইড', 'lasix', 'लैसिक्स'],
    drugClass: 'High-Ceiling Loop Diuretic',
    category: 'Cardiovascular',
    mechanismOfAction: 'Inhibits the Na+/K+/2Cl- symporter in the thick ascending limb of the loop of Henle, dramatically increasing renal excretion of water, sodium, chloride, magnesium, and potassium.',
    commonIndications: ['Acute pulmonary edema', 'Congestive heart failure fluid overload / congestion', 'Hepatic cirrhosis ascites', 'Chronic kidney disease edema'],
    secondOpinionContext: 'Second opinions regularly titrate Furosemide to achieve a "euvolemic dry weight" without tipping into prerenal azotemia (overdiuresis). Often switched to Torsemide for more predictable oral bioavailability.',
    keyMonitoringLabs: ['Daily morning dry weight (record daily changes)', 'Basic Metabolic Panel (Potassium, Sodium, Creatinine, BUN)', 'Serum Uric Acid (risk of gout)'],
    criticalInteractions: ['Aminoglycosides (additive ototoxicity)', 'Lithium (decreased clearance causes lithium toxicity)', 'Digoxin (hypokalemia induces lethal digitalis toxicity)', 'NSAIDs'],
    commonSideEffects: ['Frequent urination (within 1-2 hours)', 'Hypokalemia (low potassium)', 'Dehydration / Orthostatic lightheadedness', 'Hyperuricemia'],
    suggestedDoctorQuestions: [
      'Doctor, what is my target "dry weight", and if I gain more than 2-3 pounds in 24 hours, should I adjust my Lasix dose?',
      'Do I need a prescription potassium supplement (like Potassium Chloride) to prevent low potassium while on Furosemide?',
    ],
    vernacular: {
      hindi: {
        class: 'लूप डाइयुरेटिक (मूत्रवर्धक)',
        purpose: 'यह शरीर, फेफड़ों और पैरों से अतिरिक्त पानी और सूजन को पेशाब के जरिए तेजी से निकालता है।',
        advice: 'रोज सुबह खाली पेट अपना वजन नापें। शाम को देर से दवा न लें ताकि रात को नींद खराब न हो।',
        doctorQuestion: 'डॉक्टर, क्या मुझे इस दवा के साथ पोटेशियम का सप्लीमेंट लेने की जरूरत है?',
      },
      bengali: {
        class: 'লুপ ডাইইউরেটিক (জল নির্গমনকারী ওষুধ)',
        purpose: 'এটি শরীর, ফুসফুস ও পায়ের অতিরিক্ত জল ও ফোলাভাব প্রস্রাবের মাধ্যমে বের করে দেয়।',
        advice: 'প্রতিদিন সকালে ওজন মাপুন। রাতে প্রস্রাবের জন্য ঘুম ব্যাহত না হতে সকালে ওষুধটি নিন।',
        doctorQuestion: 'ডাক্তারবাবু, ল্যাসিক্সের সাথে কি শরীরে পটাশিয়ামের অভাব পূরণে কোনো পরিপূরক লাগবে?',
      },
    },
  },
  {
    id: 'spironolactone',
    genericName: 'Spironolactone',
    brandNames: ['Aldactone', 'Aldactazide'],
    aliases: ['spironolactone', 'स्पिरोनोलैक्टोन', 'স্পাইরোনোল্যাকটোন', 'aldactone'],
    drugClass: 'Mineralocorticoid Receptor Antagonist (MRA) / Potassium-Sparing Diuretic',
    category: 'Cardiovascular',
    mechanismOfAction: 'Competitively binds aldosterone-dependent sodium-potassium exchange sites in distal convoluted tubule and collecting duct, increasing sodium/water excretion while conserving potassium and attenuating myocardial fibrosis.',
    commonIndications: ['Heart Failure with Reduced Ejection Fraction (HFrEF NYHA Class II-IV)', 'Refractory Hypertension', 'Primary hyperaldosteronism', 'Hepatic cirrhosis ascites'],
    secondOpinionContext: 'Essential guideline-directed medical therapy (GDMT) pillar in heart failure proven to reduce mortality. Second opinions monitor closely for gynecomastia in men (where switching to Eplerenone is indicated).',
    keyMonitoringLabs: ['Serum Potassium (at baseline, 1 week, 4 weeks, and quarterly)', 'Serum Creatinine / eGFR (contraindicated if eGFR < 30 or K+ > 5.0 mEq/L)'],
    criticalInteractions: ['ACE inhibitors / ARBs (combination requires strict potassium vigilance)', 'Potassium supplements or salt substitutes', 'Trimethoprim (Bactrim antibiotic causes severe hyperkalemia)'],
    commonSideEffects: ['Hyperkalemia', 'Gynecomastia (breast tenderness in males)', 'Menstrual irregularities in females', 'Drowsiness'],
    suggestedDoctorQuestions: [
      'Doctor, because Spironolactone protects my heart muscle but raises potassium, when will we do my next electrolyte blood test?',
      'If I experience breast tenderness or swelling, can we switch to Eplerenone?',
    ],
    vernacular: {
      hindi: {
        class: 'पोटेशियम बचाने वाली मूत्रवर्धक दवा',
        purpose: 'यह दिल की मांसपेशियों में खिंचाव और सिकुड़न को रोकता है तथा हृदय विफलता में जीवन प्रत्याशा बढ़ाता है।',
        advice: 'केले, नारियल पानी और पोटेशियम युक्त नमक का अत्यधिक सेवन करने से बचें।',
        doctorQuestion: 'डॉक्टर, क्या स्पिरोनोलैक्टोन लेने से मेरे खून में पोटेशियम बढ़ने का खतरा है?',
      },
      bengali: {
        class: 'পটাসিয়াম-সংরক্ষক ডাইইউরেটিক',
        purpose: 'এটি হার্টের ক্ষতি রোধ করে এবং হার্ট ফেইলিওরে জীবনকাল বৃদ্ধি করে।',
        advice: 'অতিরিক্ত পটাসিয়ামযুক্ত খাদ্য (যেমন ডাবের জল বা কলা) পরিমিত মাত্রায় গ্রহণ করুন।',
        doctorQuestion: 'ডাক্তারবাবু, স্পাইরোনোল্যাকটোন চলাকালীন পটাশিয়াম বৃদ্ধি নিয়ন্ত্রণে কী সতর্কতা নেওয়া উচিত?',
      },
    },
  },

  // ---------------------------------------------------------------------------
  // 4. METABOLIC, STATINS & ENDOCRINE
  // ---------------------------------------------------------------------------
  {
    id: 'atorvastatin',
    genericName: 'Atorvastatin',
    brandNames: ['Lipitor', 'Atorva', 'Storvas'],
    aliases: ['atorvastatin', 'एटोरवास्टेटिन', 'অ্যাটরভাস্ট্যাটিন', 'lipitor', 'atorva'],
    drugClass: 'HMG-CoA Reductase Inhibitor (High-Intensity Statin)',
    category: 'Metabolic & Endocrine',
    mechanismOfAction: 'Competitively inhibits 3-hydroxy-3-methylglutaryl-coenzyme A reductase, the rate-limiting enzyme in cholesterol biosynthesis, upregulating hepatic LDL receptors and clearing circulating LDL-C and stabilizing vascular plaques.',
    commonIndications: ['Post-acute coronary syndrome plaque stabilization', 'Secondary prevention of atherosclerotic cardiovascular disease (ASCVD)', 'Primary hypercholesterolemia'],
    secondOpinionContext: 'Second opinions frequently evaluate statin intolerance / myalgia. Clinicians often switch between Atorvastatin (lipophilic) and Rosuvastatin (hydrophilic) or reduce dosing frequency to twice weekly to maintain plaque stabilization.',
    keyMonitoringLabs: ['Lipid Panel (Fasting LDL-C target < 70 or < 55 mg/dL in high risk)', 'Liver Function Tests (ALT/AST baseline)', 'Serum Creatine Kinase (CK if unexplained muscle pain occurs)'],
    criticalInteractions: ['Clarithromycin, Erythromycin, Ketoconazole (strong CYP3A4 inhibitors spike statin concentration)', 'Gemfibrozil (heightened rhabdomyolysis risk; Fenofibrate preferred)', 'Grapefruit juice in large volumes'],
    commonSideEffects: ['Myalgia (symmetrical muscle aches in calves/thighs)', 'Mild transaminase elevation', 'Mild elevation in fasting blood glucose'],
    suggestedDoctorQuestions: [
      'Doctor, what is our target LDL cholesterol number, and when should we repeat the fasting lipid panel?',
      'If I experience persistent leg muscle aches, should we test my Creatine Kinase level or trial Rosuvastatin?',
    ],
    vernacular: {
      hindi: {
        class: 'स्टेटिन (Statin)',
        purpose: 'यह लिवर में खराब कोलेस्ट्रॉल (LDL) को कम करता है और दिल की धमनियों में प्लाक जमने से रोकता है।',
        advice: 'यदि मांसपेशियों में असामान्य दर्द या कमजोरी महसूस हो, तो तुरंत डॉक्टर को बताएं।',
        doctorQuestion: 'डॉक्टर, मेरा एलडीएल कोलेस्ट्रॉल किस स्तर तक लाने का लक्ष्य है?',
      },
      bengali: {
        class: 'স্ট্যাটিন (Statin)',
        purpose: 'এটি রক্তে ক্ষতিকর কোলেস্টেরল (LDL) কমিয়ে হৃদরোগ ও স্ট্রোকের ঝুঁকি হ্রাস করে।',
        advice: 'পেশীতে তীব্র বা দীর্ঘস্থায়ী ব্যথা অনুভূত হলে সাথে সাথে ডাক্তারকে জানান।',
        doctorQuestion: 'ডাক্তারবাবু, আমার কোলেস্টেরল লক্ষ্যমাত্রা অর্জনে পরবর্তী লিপিড প্রোফাইল পরীক্ষা কবে করতে হবে?',
      },
    },
  },
  {
    id: 'metformin',
    genericName: 'Metformin',
    brandNames: ['Glucophage', 'Glycomet', 'Obimet'],
    aliases: ['metformin', 'मेटफॉर्मिन', 'মেটফর্মিন', 'glucophage', 'glycomet'],
    drugClass: 'Biguanide Antihyperglycemic Agent',
    category: 'Metabolic & Endocrine',
    mechanismOfAction: 'Activates AMP-activated protein kinase (AMPK), reducing hepatic gluconeogenesis, decreasing intestinal glucose absorption, and enhancing peripheral insulin sensitivity without stimulating pancreatic insulin secretion.',
    commonIndications: ['Type 2 Diabetes Mellitus foundational therapy', 'Prediabetes prevention', 'Polycystic Ovary Syndrome (PCOS) insulin resistance'],
    secondOpinionContext: 'Extended-release (Metformin ER) is frequently recommended in second opinions to completely overcome gastrointestinal distress (diarrhea/cramps). Monitored carefully as eGFR drops toward 30 ml/min.',
    keyMonitoringLabs: ['Glycated Hemoglobin (HbA1c quarterly)', 'eGFR / Serum Creatinine (contraindicated if eGFR < 30 due to lactic acidosis risk)', 'Serum Vitamin B12 (long-term therapy causes B12 malabsorption)'],
    criticalInteractions: ['Iodinated Radiocontrast Media (must hold metformin 48 hours post-contrast to prevent lactic acidosis)', 'Excessive acute alcohol intake'],
    commonSideEffects: ['Nausea, diarrhea, abdominal cramping', 'Metallic taste in mouth', 'Gradual Vitamin B12 deficiency'],
    suggestedDoctorQuestions: [
      'Doctor, can we use Metformin Extended Release (ER) taken with dinner to minimize stomach upset?',
      'Should we check my Vitamin B12 levels since I have been on Metformin for over a year?',
    ],
    vernacular: {
      hindi: {
        class: 'बिगुआनाइड एंटीडायबिटिक दवा',
        purpose: 'यह लिवर में ग्लूकोज उत्पादन को कम करता है और इंसुलिन संवेदनशीलता में सुधार करता है।',
        advice: 'पेट की परेशानी से बचने के लिए इसे हमेशा भोजन के साथ लें। एक्सटेंडेड रिलीज फॉर्म बेहतर है।',
        doctorQuestion: 'डॉक्टर, क्या लंबे समय तक मेटफॉर्मिन लेने के कारण मुझे विटामिन बी12 की जांच करानी चाहिए?',
      },
      bengali: {
        class: 'বিগুয়ানাইড ডায়াবেটিস ওষুধ',
        purpose: 'এটি লিভারে গ্লুকোজ তৈরি কমিয়ে রক্তের শর্করা স্বাভাবিক রাখতে সহায়তা করে।',
        advice: 'পেটের গ্যাস বা অস্বস্তি এড়াতে সর্বদা খাবারের মাঝে বা পরে গ্রহণ করুন।',
        doctorQuestion: 'ডাক্তারবাবু, মেটফর্মিন সেবনের কারণে কি আমার ভিটামিন বি১২ মাত্রা পরীক্ষা করা প্রয়োজন?',
      },
    },
  },
  {
    id: 'empagliflozin',
    genericName: 'Empagliflozin',
    brandNames: ['Jardiance', 'Gibtulio'],
    aliases: ['empagliflozin', 'एम्पाग्लिफ्लोज़िन', 'এমপাগ্লিফ্লোজিন', 'jardiance'],
    drugClass: 'Sodium-Glucose Cotransporter 2 (SGLT2) Inhibitor',
    category: 'Metabolic & Endocrine',
    mechanismOfAction: 'Inhibits SGLT2 in the renal proximal convoluted tubules, blocking glucose and sodium reabsorption, inducing glucosuria, reducing preload and afterload, and conferring cardiorenal preservation.',
    commonIndications: ['Heart Failure (both HFrEF and HFpEF regardless of diabetes status)', 'Type 2 Diabetes Mellitus', 'Chronic Kidney Disease progression delay'],
    secondOpinionContext: 'One of the most frequent modern second-opinion additions: cardiologists and nephrologists now add SGLT2 inhibitors for non-diabetic heart failure and kidney protection based on breakthrough clinical trials.',
    keyMonitoringLabs: ['eGFR / Renal panel', 'Serum Electrolytes', 'Urinalysis for mycotic genital infections'],
    criticalInteractions: ['Diuretics (enhances volume depletion)', 'Insulin / Sulfonylureas (reduces hypoglycemia threshold)'],
    commonSideEffects: ['Mycotic genital yeast infections', 'Mild polyuria / increased thirst', 'Euglycemic diabetic ketoacidosis (rare, during prolonged fasting or acute illness)'],
    suggestedDoctorQuestions: [
      'Doctor, even though my blood sugar is normal, does Empagliflozin provide direct protection for my heart failure and kidney function?',
      'What hygiene and hydration steps should I follow to prevent urinary tract or fungal infections while on this medication?',
    ],
    vernacular: {
      hindi: {
        class: 'SGLT2 इनहिबिटर',
        purpose: 'यह पेशाब के जरिए अतिरिक्त चीनी निकालता है और दिल तथा गुर्दों की विफलता को रोकता है।',
        advice: 'दिन भर पर्याप्त पानी पिएं और स्वच्छता का विशेष ध्यान रखें।',
        doctorQuestion: 'डॉक्टर, क्या मधुमेह न होने पर भी यह दवा मेरे दिल और गुर्दों को सुरक्षित रखेगी?',
      },
      bengali: {
        class: 'এসজিএলটি২ ইনহিবিটর',
        purpose: 'এটি প্রস্রাবের মাধ্যমে অতিরিক্ত চিনি বের করে হার্ট ও কিডনিকে সুরক্ষিত রাখে।',
        advice: 'পর্যাপ্ত জল পান করুন এবং ব্যক্তিগত পরিচ্ছন্নতা বজায় রাখুন।',
        doctorQuestion: 'ডাক্তারবাবু, ডায়াবেটিস না থাকা সত্ত্বেও কি এই ওষুধ আমার হার্ট ফেইলিওরে কার্যকরী?',
      },
    },
  },

  // ---------------------------------------------------------------------------
  // 5. GASTROINTESTINAL & ACID SUPPRESSION
  // ---------------------------------------------------------------------------
  {
    id: 'pantoprazole',
    genericName: 'Pantoprazole',
    brandNames: ['Protonix', 'Pan', 'Pantocid'],
    aliases: ['pantoprazole', 'पैंटोप्राजोल', 'প্যান্টোপ্রাজল', 'protonix', 'pan'],
    drugClass: 'Proton Pump Inhibitor (PPI)',
    category: 'Gastrointestinal',
    mechanismOfAction: 'Irreversibly binds the H+/K+ ATPase enzyme system (proton pump) of the gastric parietal cells, suppressing both basal and stimulated gastric acid secretion.',
    commonIndications: ['Gastroesophageal Reflux Disease (GERD)', 'Erosive esophagitis', 'Gastric ulcer healing and gastroprotection during DAPT (Aspirin + Clopidogrel)'],
    secondOpinionContext: 'Pantoprazole is the specifically preferred PPI in patients taking Clopidogrel because it exhibits the lowest competitive CYP2C19 inhibition compared to Omeprazole, preventing antiplatelet blunting.',
    keyMonitoringLabs: ['Serum Magnesium (long-term therapy)', 'Complete blood count', 'Bone mineral density during multi-year usage'],
    criticalInteractions: ['Drugs requiring acidic gastric pH for absorption (Ketoconazole, Iron supplements)', 'Methotrexate (increases methotrexate levels)'],
    commonSideEffects: ['Headache', 'Mild diarrhea', 'Abdominal discomfort'],
    suggestedDoctorQuestions: [
      'Doctor, should I take Pantoprazole 30 to 60 minutes before my first meal of the day for maximum acid suppression?',
      'Is Pantoprazole chosen specifically so it does not interfere with my blood-thinner Clopidogrel?',
    ],
    vernacular: {
      hindi: {
        class: 'प्रोटॉन पंप इनहिबिटर (PPI / एंटासिड)',
        purpose: 'यह पेट में तेजाब (एसिड) बनना रोकता है और सीने में जलन तथा अल्सर से बचाता है।',
        advice: 'सर्वोत्तम परिणाम के लिए इसे सुबह नाश्ते से 30-45 मिनट पहले खाली पेट लें।',
        doctorQuestion: 'डॉक्टर, क्या यह एंटासिड मेरी खून पतला करने वाली दवा क्लोपिडोग्रेल के साथ सुरक्षित है?',
      },
      bengali: {
        class: 'প্রোটন পাম্প ইনহিবিটর (PPI / অ্যান্টাসিড)',
        purpose: 'এটি পাকস্থলীতে অতিরিক্ত অ্যাসিড তৈরি কমিয়ে গ্যাস, বুকজ্বালা ও আলসার প্রতিরোধ করে।',
        advice: 'সকালের প্রাতঃরাশের ৩০-৪৫ মিনিট আগে খালি পেটে এটি গ্রহণ করুন।',
        doctorQuestion: 'ডাক্তারবাবু, ক্লোপিডোগ্রেল ওষুধের সাথে প্যান্টোপ্রাজল কি সম্পূর্ণ নিরাপদ?',
      },
    },
  },

  // ---------------------------------------------------------------------------
  // 6. RESPIRATORY & PULMONOLOGY
  // ---------------------------------------------------------------------------
  {
    id: 'salbutamol',
    genericName: 'Albuterol / Salbutamol',
    brandNames: ['Ventolin', 'ProAir', 'Asthalin'],
    aliases: ['salbutamol', 'albuterol', 'सालबुटामोल', 'সালবুটামল', 'asthalin', 'ventolin'],
    drugClass: 'Short-Acting Beta-2 Adrenergic Agonist (SABA)',
    category: 'Pulmonary',
    mechanismOfAction: 'Stimulates adenylate cyclase in bronchial smooth muscle, increasing intracellular cyclic AMP, resulting in rapid relaxation of bronchial smooth muscle and quick bronchodilation.',
    commonIndications: ['Acute relief of bronchospasm in Asthma and COPD', 'Exercise-induced bronchospasm prophylaxis'],
    secondOpinionContext: 'Overreliance on rescue SABA inhalers (>2 canisters/year or >2 uses/week) signals poor controller therapy. Second opinions regularly upgrade to inhaled corticosteroid-formoterol (SMART therapy).',
    keyMonitoringLabs: ['Peak Expiratory Flow (PEF) / Spirometry', 'Serum Potassium (high doses cause transient hypokalemia)'],
    criticalInteractions: ['Non-selective beta blockers (Propranolol, Carvedilol antagonize bronchodilation)', 'MAO inhibitors and TCAs'],
    commonSideEffects: ['Tremor / shakiness in hands', 'Tachycardia / heart racing', 'Restlessness'],
    suggestedDoctorQuestions: [
      'Doctor, if I am using my rescue inhaler more than twice a week, do we need to add or adjust a daily maintenance steroid inhaler?',
      'Am I using the correct inhalation technique, or should I be using a spacer device with my inhaler?',
    ],
    vernacular: {
      hindi: {
        class: 'ब्रोंकोडाइलेटर (अस्थमा राहत इनहेलर)',
        purpose: 'यह सांस की नलियों को तुरंत खोलकर अस्थमा और सांस फूलने की तकलीफ में राहत देता है।',
        advice: 'इसे आपातकालीन सांस फूलने के लिए पास रखें। यदि हफ्ते में 2 बार से अधिक जरूरत पड़े तो डॉक्टर को बताएं।',
        doctorQuestion: 'डॉक्टर, क्या मुझे इनहेलर के साथ स्पेसर (spacer) का उपयोग करना चाहिए?',
      },
      bengali: {
        class: 'ব্রঙ্কোডাইলেটর (জরুরি ইনহেলার)',
        purpose: 'এটি দ্রুত ফুসফুসের শ্বাসনালী প্রসারিত করে শ্বাসকষ্ট দূর করে।',
        advice: 'জরুরি প্রয়োজনে এটি কাছে রাখুন। সপ্তাহে দুবারের বেশি লাগলে নিয়ন্ত্রক ওষুধের পরামর্শ নিন।',
        doctorQuestion: 'ডাক্তারবাবু, ইনহেলারটির কার্যকারিতা বাড়াতে আমার কি স্পেসার ব্যবহার করা উচিত?',
      },
    },
  },

  // ---------------------------------------------------------------------------
  // 7. ANALGESICS & PAIN MANAGEMENT
  // ---------------------------------------------------------------------------
  {
    id: 'paracetamol',
    genericName: 'Paracetamol / Acetaminophen',
    brandNames: ['Tylenol', 'Calpol', 'Dolo', 'Crocin', 'Panadol'],
    aliases: ['paracetamol', 'acetaminophen', 'पेरासिटामोल', 'প্যারাসিটামল', 'tylenol', 'dolo', 'calpol', 'crocin'],
    drugClass: 'Centrally Acting Analgesic and Antipyretic',
    category: 'Pain & Neuropathy',
    mechanismOfAction: 'Inhibits central prostaglandin synthesis in the central nervous system and acts on the hypothalamic thermoregulatory center to dissipate heat, with negligible peripheral anti-inflammatory action.',
    commonIndications: ['Mild to moderate musculoskeletal pain', 'Fever reduction', 'First-line analgesic in cardiovascular and renal disease patients where NSAIDs are hazardous'],
    secondOpinionContext: 'Crucial clinical nuance: Cardiologists and nephrologists strongly recommend Paracetamol over Ibuprofen/Diclofenac because NSAIDs spike blood pressure, blunt ACE-I/ARBs, and induce acute kidney injury.',
    keyMonitoringLabs: ['Liver Function Tests (ALT/AST in chronic high-dose therapy)', 'Total 24-hour cumulative dose (< 3000mg to 4000mg maximum per day)'],
    criticalInteractions: ['Chronic heavy alcohol consumption (depletes hepatic glutathione, increasing toxic NAPQI metabolite)', 'Warfarin (long-term high-dose paracetamol can elevate INR)'],
    commonSideEffects: ['Rare at therapeutic doses; severe hepatotoxicity in intentional or accidental overdose'],
    suggestedDoctorQuestions: [
      'Doctor, is Paracetamol the safest pain reliever for me considering my heart, blood pressure, and kidney medications?',
      'What is the maximum daily milligram limit I can safely consume without stressing my liver?',
    ],
    vernacular: {
      hindi: {
        class: 'एंटीपायरेटिक और एनाल्जेसिक (बुखार और दर्द निवारक)',
        purpose: 'यह सिरदर्द, शरीर दर्द और बुखार में सुरक्षित राहत देता है बिना गुर्दे या दिल को नुकसान पहुंचाए।',
        advice: '24 घंटे में कुल खुराक 3000-4000 मिलीग्राम से अधिक न होने दें। अन्य खांसी-जुकाम की दवाओं में पेरासिटामोल की मात्रा जरूर जांचें।',
        doctorQuestion: 'डॉक्टर, मेरे दिल और ब्लड प्रेशर की दवाओं के साथ क्या पेरासिटामोल सबसे सुरक्षित दर्द निवारक है?',
      },
      bengali: {
        class: 'জ্বর ও ব্যথানাশক ওষুধ',
        purpose: 'এটি রক্তচাপ বা কিডনির ক্ষতি না করে নিরাপদভাবে জ্বর ও শরীরে ব্যথা উপশম করে।',
        advice: '২৪ ঘণ্টায় মোট ৩০০০ মিলিগ্রামের বেশি গ্রহণ করবেন না। অন্য ওষুধের সাথে ওভারডোজ এড়িয়ে চলুন।',
        doctorQuestion: 'ডাক্তারবাবু, আমার হার্ট ও প্রেসারের ওষুধের সাথে প্যারাসিটামল কি সবচেয়ে নিরাপদ পেইনকিলার?',
      },
    },
  },
];

// =============================================================================
// EVERYDAY HOME WELLNESS & SUPPORTIVE SELF-CARE GUIDELINES
// (Hydration, warm water, salt water gargles, comfort measures)
// =============================================================================

export const EVERYDAY_WELLNESS_GUIDELINES: EverydayWellnessGuideline[] = [
  {
    symptom: 'Common Cold, Congestion & Runny Nose',
    aliases: ['cold', 'runny nose', 'stuffy nose', 'nasal congestion', 'sneezing', 'जुकाम', 'सर्दी', 'ঠান্ডা', 'সর্দি'],
    supportiveCare: [
      'Sip warm water or clear herbal broths throughout the day to loosen mucus and soothe inflamed airway passages.',
      'Perform steam inhalation (moist warm vapor) for 5-10 minutes twice daily to open congested nasal passages.',
      'Elevate your head with an extra pillow during sleep to reduce post-nasal drip and coughing at night.',
    ],
    hydrationAdvice: 'Maintain active fluid intake (approx 2 to 2.5 liters of warm water daily, unless on strict congestive heart failure fluid restriction).',
    clinicalRedFlag: 'If fever exceeds 102°F (38.9°C), or if you experience shortness of breath, chest tightness, or symptoms lasting over 10 days, consult a physician immediately.',
    vernacular: {
      hindi: {
        care: 'दिन भर हल्का गुनगुना पानी पिएं। दिन में दो बार भाप (steam) लें और सोते समय सिर को थोड़ा ऊंचा रखें।',
        hydration: 'पर्याप्त मात्रा में गुनगुना पानी, सूप या हर्बल चाय पिएं ताकि कफ आसानी से बाहर निकल सके।',
        warning: 'यदि बुखार 102 डिग्री से अधिक हो या सांस लेने में परेशानी हो, तो तुरंत डॉक्टर से संपर्क करें।',
      },
      bengali: {
        care: 'সারাদিন ঈষদুষ্ণ গরম জল পান করুন। দিনে দুবার ভাপ (steam) নিন এবং ঘুমানোর সময় মাথা উঁচু রাখুন।',
        hydration: 'পর্যাপ্ত উষ্ণ জল ও স্যুপ পান করুন যাতে শ্লেষ্মা পাতলা হয়ে পরিষ্কার হতে পারে।',
        warning: 'যদি জ্বর ১০২ ডিগ্রির বেশি হয় বা শ্বাসকষ্ট দেখা দেয়, তবে অবিলম্বে ডাক্তারের পরামর্শ নিন।',
      },
    },
  },
  {
    symptom: 'Sore Throat & Pharyngeal Irritation',
    aliases: ['sore throat', 'throat pain', 'throat irritation', 'difficulty swallowing', 'gargle', 'गले में खराश', 'गले का दर्द', 'গলা ব্যথা', 'গলা খুশখুশ'],
    supportiveCare: [
      'Gargle with warm salt water (1/2 teaspoon of table salt in 1 cup of warm water) 3 to 4 times daily to draw out excess fluid and reduce pharyngeal swelling.',
      'Sip warm water with a teaspoon of pure honey and lemon (natural demulcent that coats and calms irritated throat lining).',
      'Avoid icy cold drinks, smoking, and excessively spicy foods that aggravate mucosal inflammation.',
    ],
    hydrationAdvice: 'Frequent small sips of warm fluids keep mucosal membranes lubricated and promote lymphatic drainage.',
    clinicalRedFlag: 'Seek urgent clinical evaluation if you experience inability to swallow saliva (drooling), difficulty opening your mouth (trismus), or asymmetric tonsillar swelling.',
    vernacular: {
      hindi: {
        care: 'हल्के गुनगुने पानी में आधा चम्मच नमक मिलाकर दिन में 3-4 बार गरारे करें। शहद-नींबू वाला गुनगुना पानी गले को आराम देता है।',
        hydration: 'गले को तर रखने के लिए बार-बार थोड़ा-थोड़ा गुनगुना पानी पीते रहें।',
        warning: 'यदि थूक निगलने में असमर्थता हो या मुंह खोलने में गंभीर दर्द हो, तो तुरंत ईएनटी डॉक्टर को दिखाएं।',
      },
      bengali: {
        care: 'হালকা গরম জলে আধা চামচ লবণ মিশিয়ে দিনে ৩-৪ বার কুলকুচি বা গার্গল করুন। মধু ও লেবুযুক্ত গরম জল গলায় আরাম দেয়।',
        hydration: 'গলা আর্দ্র রাখতে ঘন ঘন অল্প অল্প উষ্ণ জল পান করুন।',
        warning: 'যদি ঢোক গিলতে প্রচণ্ড কষ্ট হয় বা কথা বলতে না পারেন, তবে অবিলম্বে চিকিৎসকের কাছে যান।',
      },
    },
  },
  {
    symptom: 'Mild Dehydration & Heat Fatigue',
    aliases: ['dehydration', 'feeling thirsty', 'dry mouth', 'dark urine', 'fatigue', 'weakness', 'पानी की कमी', 'कमजोरी', 'জলশূন্যতা', 'দুর্বলতা'],
    supportiveCare: [
      'Sip Oral Rehydration Salts (ORS) solution mixed precisely according to package instructions (clean potable water) to replenish both electrolytes (sodium, potassium) and glucose.',
      'Rest in a cool, shaded environment and avoid strenuous physical exertion under direct sunlight.',
      'Monitor urine color: aim for pale straw-colored urine indicating balanced hydration.',
    ],
    hydrationAdvice: 'Drink 200-300 ml of fluids every 20-30 minutes rather than chugging large volumes at once.',
    clinicalRedFlag: 'If you experience absence of urination for over 8 hours, confusion, severe dizziness when standing, or rapid heart rate, proceed to urgent care.',
    vernacular: {
      hindi: {
        care: 'ओआरएस (ORS) या नारियल पानी पिएं। धूप से दूर ठंडे स्थान पर आराम करें।',
        hydration: 'एक साथ बहुत सारा पानी पीने के बजाय हर 20-30 मिनट में थोड़ा-थोड़ा पानी या इलेक्ट्रॉल पिएं।',
        warning: 'यदि 8 घंटे से पेशाब न आया हो या चक्कर खाकर बेहोशी आए, तो तुरंत अस्पताल जाएं।',
      },
      bengali: {
        care: 'ওআরএস (ORS) বা ডাবের জল পান করুন। রোদে পরিশ্রম না করে ছায়াযুক্ত স্থানে বিশ্রাম নিন।',
        hydration: 'একবারে বেশি জল না খেয়ে অল্প অল্প করে বারে বারে তরল পান করুন।',
        warning: 'যদি ৮ ঘণ্টার বেশি প্রস্রাব না হয় বা চরম মাথা ঘোরা দেখা দেয়, তবে দ্রুত জরুরি বিভাগে যান।',
      },
    },
  },
  {
    symptom: 'Mild Acid Indigestion & Heartburn',
    aliases: ['acid', 'acidity', 'heartburn', 'indigestion', 'gas', 'sour burps', 'एसिडिटी', 'पेट में गैस', 'বুকজ্বালা', 'অ্যাসিডিটি'],
    supportiveCare: [
      'Remain upright for at least 2 to 3 hours after eating; avoid lying flat immediately following a meal.',
      'Eat smaller, more frequent meals rather than large, heavy, fatty or highly spiced dinners.',
      'Elevate the head of your bed by 6 inches using bed risers to use gravity against nighttime acid reflux.',
    ],
    hydrationAdvice: 'Drink water between meals rather than during meals to avoid distending the stomach and forcing acid upward.',
    clinicalRedFlag: 'Crushing or radiating chest pain, pain traveling to the left arm or jaw, or sweating is a potential cardiac emergency (STEMI) — call 112 immediately.',
    vernacular: {
      hindi: {
        care: 'भोजन के तुरंत बाद न लेटें। कम से कम 2 घंटे सीधे बैठें या टहलें। तला-भुना और अत्यधिक तीखा खाना न खाएं।',
        hydration: 'खाना खाते समय बहुत अधिक पानी न पिएं; भोजन के आधे घंटे बाद सामान्य पानी पिएं।',
        warning: 'यदि सीने में भारीपन, पसीना और दर्द बाएं हाथ या जबड़े में फैले तो यह गैस नहीं, दिल का दौरा हो सकता है—तुरंत 112 पर कॉल करें।',
      },
      bengali: {
        care: 'খাওয়ার সাথে সাথে শুয়ে পড়বেন না। অন্তত ২ ঘণ্টা সোজা থাকুন। অতিরিক্ত তেলমশলাযুক্ত খাবার এড়িয়ে চলুন।',
        hydration: 'খাওয়ার মাঝে অতিরিক্ত জল না খেয়ে খাওয়ার ৩০ মিনিট পর জল পান করুন।',
        warning: 'বুকে তীব্র চাপ, ঘাম হওয়া বা ব্যথা বাম হাতে ছড়ালে তা অবহেলা করবেন না—অবিলম্বে জরুরি হাসপাতালে যান।',
      },
    },
  },
];

// =============================================================================
// CLINICAL DEPARTMENT TRIAGE & SPECIALIST REFERRAL DIRECTORY
// Helps patients navigate to the appropriate medical department based on their
// reported symptoms and consultation differences.
// =============================================================================

export interface DepartmentTriageRecommendation {
  id: string;
  departmentName: string;
  specialistTitle: string;
  symptomTriggers: string[];
  aliases: string[];
  clinicalRationale: string;
  recommendedDiagnosticsToBring: string[];
  tailoredWellnessTips: string[];
  suggestedConsultationQuestions: string[];
  redFlagThreshold: string;
  vernacular: {
    hindi: {
      department: string;
      specialist: string;
      rationale: string;
      advice: string;
      doctorQuestion: string;
    };
    bengali: {
      department: string;
      specialist: string;
      rationale: string;
      advice: string;
      doctorQuestion: string;
    };
  };
}

export const CLINICAL_DEPARTMENT_TRIAGE: DepartmentTriageRecommendation[] = [
  {
    id: 'cardiology',
    departmentName: 'Cardiology (Heart & Cardiovascular)',
    specialistTitle: 'Consultant Cardiologist / Electrophysiologist',
    symptomTriggers: ['heart', 'chest pain', 'chest heaviness', 'palpitation', 'racing heart', 'blood pressure', 'high bp', 'hypertension', 'angina', 'stent'],
    aliases: ['दिल', 'सीने में दर्द', 'रक्तचाप', 'हृदय', 'छाती में भारीपन', 'छाती में दर्द', 'छाती', 'হৃদযন্ত্র', 'বুকের ব্যথা', 'বুকে ব্যথা', 'হৃদপিণ্ড', 'উচ্চ রক্তচাপ', 'কার্ডিওলজি', 'cardio'],
    clinicalRationale: 'Chest tightness, palpitations, and blood pressure fluctuations require cardiovascular assessment to evaluate coronary perfusion, myocardial function, and arrhythmia risks.',
    recommendedDiagnosticsToBring: [
      'Recent 12-lead Electrocardiogram (ECG / EKG)',
      '2D Echocardiogram with Ejection Fraction (EF) report',
      'Fasting Lipid Profile (Total Cholesterol, LDL, HDL, Triglycerides)',
      '7-day home Blood Pressure morning/evening log',
    ],
    tailoredWellnessTips: [
      'Maintain dietary sodium below 2,000 mg per day; avoid processed and canned foods.',
      'Sip room-temperature or warm water; avoid sudden immersion in cold showers.',
      'Engage in gentle flat walking only if cleared by your physician; avoid heavy isometric straining.',
      'Never abruptly stop prescribed beta-blockers or antihypertensives without medical supervision.',
    ],
    suggestedConsultationQuestions: [
      'Doctor, does my chest tightness or fatigue indicate coronary ischemia or microvascular disease?',
      'Would a treadmill stress test (TMT) or CT coronary angiogram clarify my risk profile?',
      'Are my current blood pressure medications protecting my heart without causing orthostatic drops?',
    ],
    redFlagThreshold: 'Crushing central chest pain radiating to left arm/jaw, acute sweating, or sudden shortness of breath warrants immediate 112 / EMS emergency dispatch.',
    vernacular: {
      hindi: {
        department: 'हृदय रोग विभाग (कार्डियोलॉजी - Cardiology)',
        specialist: 'हृदय रोग विशेषज्ञ (Cardiologist)',
        rationale: 'सीने में बेचैनी, धड़कन तेज होना और रक्तचाप की जांच के लिए कार्डियोलॉजिस्ट से परामर्श आवश्यक है।',
        advice: 'खाने में नमक कम करें, गुनगुना पानी पिएं और भारी वजन उठाने से बचें।',
        doctorQuestion: 'डॉक्टर, क्या मेरे सीने की जकड़न दिल से संबंधित है और क्या मुझे ईसीजी या इको टेस्ट कराना चाहिए?',
      },
      bengali: {
        department: 'হৃদরোগ বিভাগ (কার্ডিওলজি - Cardiology)',
        specialist: 'হৃদরোগ বিশেষজ্ঞ (Cardiologist)',
        rationale: 'বুকে ভারী ভাব, দ্রুত হৃদস্পন্দন এবং রক্তচাপের তারতম্যের জন্য কার্ডিওলজিস্টের পরামর্শ প্রয়োজন।',
        advice: 'খাবারে লবণের পরিমাণ কমান, উষ্ণ জল পান করুন এবং অতিরিক্ত পরিশ্রম এড়িয়ে চলুন।',
        doctorQuestion: 'ডাক্তারবাবু, আমার বুকের অস্বস্তি কি হৃদযন্ত্রের সমস্যার কারণে? আমার কি নতুন কোনো ইসিজি বা ইকো পরীক্ষা প্রয়োজন?',
      },
    },
  },
  {
    id: 'pulmonology',
    departmentName: 'Pulmonology (Respiratory & Chest Medicine)',
    specialistTitle: 'Pulmonologist / Chest Physician',
    symptomTriggers: ['cough', 'chronic cough', 'wheezing', 'asthma', 'breathless', 'shortness of breath', 'bronchitis', 'phlegm', 'copd', 'lungs'],
    aliases: ['खांसी', 'दमा', 'सांस फूलना', 'फेफड़े', 'কাশি', 'শ্বাসকষ্ট', 'হাঁপানি', 'ফুসফুস', 'পালমোনোলজি'],
    clinicalRationale: 'Persistent cough, wheezing, and exertional breathlessness necessitate pulmonary functional testing to differentiate asthma, COPD, bronchitis, or medication-induced bronchospasm.',
    recommendedDiagnosticsToBring: [
      'Chest X-Ray (PA view) or High-Resolution CT (HRCT) Thorax',
      'Spirometry / Pulmonary Function Test (PFT) with reversibility',
      'Pulse Oximeter oxygen saturation (SpO2) readings at rest and post-walking',
      'Exact names and dosages of all current inhalers and spacers',
    ],
    tailoredWellnessTips: [
      'Sip warm water throughout the day to keep bronchial secretions thin and easy to clear.',
      'Take moist steam inhalation for 5-10 minutes twice daily; avoid extremely cold drinks.',
      'Practice pursed-lip breathing during bouts of exertion or shortness of breath.',
      'Use a hypoallergenic mattress and wash bedding in hot water to minimize dust mite triggers.',
    ],
    suggestedConsultationQuestions: [
      'Doctor, is my chronic cough related to asthma, chronic bronchitis, or an adverse medication effect like an ACE inhibitor?',
      'Am I using the correct technique with my inhaler, and should I add a spacer device?',
      'Would pulmonary rehabilitation exercises help improve my breathing capacity?',
    ],
    redFlagThreshold: 'Severe difficulty speaking full sentences, blue tint on lips/fingertips (cyanosis), or oxygen saturation dropping below 90% requires urgent emergency care.',
    vernacular: {
      hindi: {
        department: 'श्वसन एवं फेफड़ा रोग विभाग (पल्मोनोलॉजी - Pulmonology)',
        specialist: 'फेफड़ा रोग विशेषज्ञ (Pulmonologist)',
        rationale: 'लगातार खांसी, सांस फूलने या घरघराहट की स्थिति में फेफड़ों की कार्यक्षमता जांचने के लिए पल्मोनोलॉजिस्ट से मिलें।',
        advice: 'दिन भर गुनगुना पानी पिएं, भाप लें और धूल-धुएं व ठंडी हवा से बचाव रखें।',
        doctorQuestion: 'डॉक्टर, क्या मेरी खांसी किसी दवा के प्रभाव से है या मुझे इनहेलर व स्पिरोमेट्री टेस्ट की आवश्यकता है?',
      },
      bengali: {
        department: 'বক্ষ ও ফুসফুস রোগ বিভাগ (পালমোনোলজি - Pulmonology)',
        specialist: 'বক্ষব্যাধি বিশেষজ্ঞ (Pulmonologist)',
        rationale: 'দীর্ঘস্থায়ী কাশি, শ্বাসকষ্ট বা বুকে সাঁই সাঁই শব্দের জন্য বক্ষব্যাধি বিশেষজ্ঞের কাছে যাওয়া প্রয়োজন।',
        advice: 'ঈষদুষ্ণ গরম জল পান করুন, দিনে দুবার গরম ভাপ নিন এবং ধুলোবালি ও ঠান্ডা থেকে সাবধানে থাকুন।',
        doctorQuestion: 'ডাক্তারবাবু, আমার এই কাশি কি কোনো ওষুধের পার্শ্বপ্রতিক্রিয়া নাকি হাঁপানির কারণে? আমার কি স্পাইরোমেট্রি টেস্ট দরকার?',
      },
    },
  },
  {
    id: 'neurology',
    departmentName: 'Neurology (Brain & Nervous System)',
    specialistTitle: 'Consultant Neurologist',
    symptomTriggers: ['headache', 'migraine', 'dizziness', 'vertigo', 'numbness', 'tingling', 'nerve pain', 'seizure', 'tremor', 'fainting', 'neuralgia'],
    aliases: ['सिरदर्द', 'माइग्रेन', 'चक्कर', 'सुन्नपन', 'न्यूरोलॉजी', 'মাথা ঘোরা', 'মাইগ্রেন', 'অসাড়তা', 'স্নায়ু', 'মস্তিষ্ক'],
    clinicalRationale: 'Recurrent headaches, focal numbness, neuropathic tingling, or balance disturbances indicate the need for a specialized neurological cranial and peripheral nerve assessment.',
    recommendedDiagnosticsToBring: [
      'Brain MRI / CT Scan neuroimaging films and formal radiologist reports',
      'Headache diary tracking frequency, triggers, and pain severity',
      'Fasting Blood Glucose and Serum Vitamin B12 levels',
      'Cervical spine X-ray if neck radiation or hand numbness is present',
    ],
    tailoredWellnessTips: [
      'Maintain a consistent 7-8 hour sleep schedule; avoid irregular sleep cycles.',
      'Follow the 20-20-20 rule to alleviate digital eye strain and occipital tension.',
      'Drink 2 to 2.5 liters of water daily; mild dehydration triggers migraine attacks.',
      'Avoid sudden rapid head movements if experiencing positional vertigo.',
    ],
    suggestedConsultationQuestions: [
      'Doctor, does my dizziness point to an inner ear vestibular issue or a central neurological cause?',
      'Is my headache a primary migraine or related to cervical tension and blood pressure?',
      'Do my symptoms warrant nerve conduction studies (NCS) or dedicated brain MRI?',
    ],
    redFlagThreshold: 'Sudden explosive "thunderclap" headache, facial drooping, one-sided arm weakness, or slurred speech requires immediate 112 / EMS stroke evaluation.',
    vernacular: {
      hindi: {
        department: 'तंत्रिका एवं मस्तिष्क रोग विभाग (न्यूरोलॉजी - Neurology)',
        specialist: 'न्यूरोलॉजिस्ट (Neurologist)',
        rationale: 'लगातार सिरदर्द, चक्कर आने, हाथ-पैरों में झनझनाहट या सुन्नपन के लिए न्यूरोलॉजिस्ट से जांच कराएं।',
        advice: 'समय पर सोएं, पर्याप्त पानी पिएं और अचानक तेज रोशनी या अत्यधिक स्क्रीन से बचें।',
        doctorQuestion: 'डॉक्टर, क्या मेरे सिरदर्द और चक्कर का कारण नसों का खिंचाव है या इसके लिए एमआरआई जांच करानी होगी?',
      },
      bengali: {
        department: 'স্নায়ু ও মস্তিষ্ক রোগ বিভাগ (নিউরোলজি - Neurology)',
        specialist: 'স্নায়ুরোগ বিশেষজ্ঞ (Neurologist)',
        rationale: 'তীব্র মাথাব্যথা, মাথা ঘোরা বা হাত-পায়ে অবশ ভাবের সঠিক কারণ জানতে নিউরোলজিস্টের পরামর্শ নেওয়া উচিত।',
        advice: 'নিয়মিত ৭-৮ ঘণ্টা ঘুম নিশ্চিত করুন, প্রচুর জল পান করুন এবং একটানা মোবাইল বা স্ক্রিন দেখা এড়িয়ে চলুন।',
        doctorQuestion: 'ডাক্তারবাবু, আমার মাথা ঘোরার সমস্যা কি কানের ব্যালেন্সের ত্রুটি নাকি মস্তিষ্কের স্নায়ুজনিত সমস্যা?',
      },
    },
  },
  {
    id: 'orthopedics',
    departmentName: 'Orthopedics & Spine Care',
    specialistTitle: 'Consultant Orthopedic Surgeon / Physiatrist',
    symptomTriggers: ['joint', 'knee', 'spine', 'back pain', 'sciatica', 'shoulder', 'arthritis', 'osteoarthritis', 'fracture', 'hip pain', 'stiffness'],
    aliases: ['हड्डी', 'घुटने का दर्द', 'जोड़ों का दर्द', 'कमर दर्द', 'ऑर्थोपेडिक', 'হাঁটুর ব্যথা', 'কোমর ব্যথা', 'গাঁটের ব্যথা', 'হাড়', 'অর্থোপেডিক'],
    clinicalRationale: 'Joint degeneration, spinal nerve impingement, and chronic musculoskeletal pain benefit from an orthopedic evaluation to preserve joint mobility and prevent deformity.',
    recommendedDiagnosticsToBring: [
      'Standing Weight-Bearing X-Rays of affected joints (Knees/Hips/Spine)',
      'Spine MRI scan if leg sciatica or arm radiculopathy is present',
      'Serum Uric Acid and Erythrocyte Sedimentation Rate (ESR)',
      'Bone Mineral Density (DEXA scan) if osteoporosis is suspected',
    ],
    tailoredWellnessTips: [
      'Apply warm moist towels for 15-20 minutes before morning movement to ease joint stiffness.',
      'Wear supportive, cushioned footwear; avoid walking barefoot on hard tile floors.',
      'Perform non-weight-bearing exercises like stationary cycling or gentle water walking.',
      'Avoid high-impact jumping and lifting heavy objects greater than 5 kg.',
    ],
    suggestedConsultationQuestions: [
      'Doctor, what grade of osteoarthritis do my X-rays indicate, and is cartilage preservation possible?',
      'Would guided physiotherapy and core stabilization help reduce my reliance on pain tablets?',
      'Are joint injections or ergonomic braces appropriate for my stage of joint wear?',
    ],
    redFlagThreshold: 'Sudden inability to bear any weight on a joint, joint with hot red swelling and fever, or loss of bowel/bladder control with back pain requires emergency attention.',
    vernacular: {
      hindi: {
        department: 'हड्डी, जोड़ एवं रीढ़ रोग विभाग (ऑर्थोपेडिक्स - Orthopedics)',
        specialist: 'हड्डी एवं जोड़ विशेषज्ञ (Orthopedic Specialist)',
        rationale: 'घुटनों, कमर या जोड़ों के दर्द और अकड़न की जांच और सुरक्षित इलाज के लिए ऑर्थोपेडिक सर्जन से संपर्क करें।',
        advice: 'सुबह जोड़ों पर गर्म सिकाई करें, आरामदायक जूते पहनें और भारी वजन न उठाएं।',
        doctorQuestion: 'डॉक्टर, क्या फिजियोथेरेपी और हल्के व्यायाम से मेरे जोड़ों का दर्द ठीक हो सकता है बिना पेनकिलर लिए?',
      },
      bengali: {
        department: 'হাড় ও সন্ধি রোগ বিভাগ (অর্থোপেডিকস - Orthopedics)',
        specialist: 'হাড় ও জয়েন্ট বিশেষজ্ঞ (Orthopedic Surgeon)',
        rationale: 'হাঁটু, কোমর বা গাঁটের তীব্র ব্যথার সঠিক মূল্যায়ন ও চিকিৎসার জন্য অর্থোপেডিক বিশেষজ্ঞের পরামর্শ নিন।',
        advice: 'হালকা গরম সেঁক দিন, নরম জুতো ব্যবহার করুন এবং ভারী জিনিস তোলা থেকে বিরত থাকুন।',
        doctorQuestion: 'ডাক্তারবাবু, আমার হাঁটুর ব্যথায় ব্যথানাশক ওষুধ খাওয়ার চেয়ে ফিজিওথেরাপি কি বেশি নিরাপদ ও কার্যকর হবে?',
      },
    },
  },
  {
    id: 'gastroenterology',
    departmentName: 'Gastroenterology & Hepatology',
    specialistTitle: 'Consultant Gastroenterologist',
    symptomTriggers: ['stomach', 'abdomen', 'acidity', 'gas', 'indigestion', 'acid reflux', 'gerd', 'heartburn', 'bloating', 'liver', 'constipation', 'diarrhea'],
    aliases: ['पेट दर्द', 'गैस', 'एसिडिटी', 'लीवर', 'গ্যাস্ট্রো', 'পেট ব্যথা', 'বুকজ্বালা', 'অ্যাসিডিটি', 'যকৃৎ'],
    clinicalRationale: 'Chronic acid reflux, epigastric burning, altered bowel habits, or liver function abnormalities require gastroenterological evaluation to prevent peptic ulceration and esophageal complications.',
    recommendedDiagnosticsToBring: [
      'Whole Abdominal Ultrasonography (USG) report',
      'Liver Function Tests (Total Bilirubin, SGOT/AST, SGPT/ALT, Alkaline Phosphatase)',
      'Complete Blood Count (CBC) and stool routine test if diarrhea/bleeding occurred',
      'Previous Upper GI Endoscopy or Colonoscopy reports',
    ],
    tailoredWellnessTips: [
      'Eat smaller, frequent meals; avoid large, heavy, oily, or heavily spiced meals.',
      'Remain upright for at least 2 hours after meals; avoid lying flat immediately after eating.',
      'Drink room-temperature water 30 minutes after meals rather than during eating.',
      'Elevate the head of your bed by 6 inches if nighttime acid regurgitation wakes you.',
    ],
    suggestedConsultationQuestions: [
      'Doctor, is my persistent acidity caused by GERD, an H. pylori infection, or a gastric ulcer?',
      'Do I need an upper GI endoscopy to inspect my stomach lining?',
      'How long can I safely stay on PPI antacids like Pantoprazole without mineral absorption risks?',
    ],
    redFlagThreshold: 'Vomiting blood or dark coffee-ground material, black tarry stools, or persistent difficulty swallowing food requires immediate urgent hospital evaluation.',
    vernacular: {
      hindi: {
        department: 'पेट एवं लिवर रोग विभाग (गैस्ट्रोएंटरोलॉजी - Gastroenterology)',
        specialist: 'पेट एवं पाचन रोग विशेषज्ञ (Gastroenterologist)',
        rationale: 'लगातार एसिडिटी, पेट दर्द, गैस या पाचन संबंधी परेशानियों के सटीक निदान के लिए गैस्ट्रोएंटरोलॉजिस्ट से मिलें।',
        advice: 'खाने के तुरंत बाद न लेटें, हल्का सुपाच्य भोजन लें और अधिक मिर्च-मसाले से बचें।',
        doctorQuestion: 'डॉक्टर, क्या मेरी एसिडिटी के लिए एंडोस्कोपी जांच जरूरी है और क्या यह दवा लंबे समय के लिए सुरक्षित है?',
      },
      bengali: {
        department: 'পরিপাকতন্ত্র ও লিভার রোগ বিভাগ (গ্যাস্ট্রোএন্টারোলজি - Gastroenterology)',
        specialist: 'গ্যাস্ট্রোএন্টারোলজিস্ট (Gastroenterologist)',
        rationale: 'ঘন ঘন বুকজ্বালা, পেটে ব্যথা, গ্যাস বা হজমের সমস্যার জন্য গ্যাস্ট্রোএন্টারোলজিস্টের সাথে যোগাযোগ করুন।',
        advice: 'খাওয়ার পর ২ ঘণ্টা সোজা থাকুন, অতিরিক্ত মশলাযুক্ত খাবার এড়িয়ে চলুন এবং অল্প করে বারে বারে খান।',
        doctorQuestion: 'ডাক্তারবাবু, আমার পেটের সমস্যার জন্য কি কোনো এন্ডোস্কোপি পরীক্ষা করা প্রয়োজন?',
      },
    },
  },
  {
    id: 'endocrinology',
    departmentName: 'Endocrinology & Diabetology',
    specialistTitle: 'Consultant Endocrinologist / Diabetologist',
    symptomTriggers: ['diabetes', 'blood sugar', 'glucose', 'hba1c', 'insulin', 'thyroid', 'tsh', 'hormone', 'unexplained weight gain', 'weight loss'],
    aliases: ['मधुमेह', 'शुगर', 'थायरॉयड', 'ডায়াবেটিস', 'সুগার', 'থাইরয়েড', 'এন্ডোক্রিনোলজি'],
    clinicalRationale: 'Glycemic volatility, elevated HbA1c, and thyroid dysregulation require comprehensive endocrine oversight to prevent microvascular and macrovascular complications.',
    recommendedDiagnosticsToBring: [
      'Glycated Hemoglobin (HbA1c) test result from the last 3 months',
      'Fasting and 2-hour Postprandial Blood Glucose logbook',
      'Thyroid Panel (TSH, Free T3, Free T4)',
      'Serum Creatinine, eGFR, and Urine Microalbumin-to-Creatinine Ratio',
    ],
    tailoredWellnessTips: [
      'Distribute complex carbohydrate intake evenly across meals; avoid refined sugars and sweetened juices.',
      'Engage in 30 minutes of moderate aerobic activity (e.g. brisk walking) 5 days a week.',
      'Stay well hydrated with clean water to support renal clearance of excess glucose.',
      'Inspect your feet daily for small cuts, blisters, or temperature changes.',
    ],
    suggestedConsultationQuestions: [
      'Doctor, how can we optimize my medications to achieve my target HbA1c without causing low blood sugar (hypoglycemia)?',
      'Would an SGLT2 inhibitor (like Empagliflozin) provide additional cardiorenal protection for me?',
      'How frequently should we monitor my thyroid levels and kidney filtration markers?',
    ],
    redFlagThreshold: 'Severe confusion, fruity breath odor, persistent vomiting with high sugars, or profound shakiness and sweating (hypoglycemia <70 mg/dL) requires immediate emergency intervention.',
    vernacular: {
      hindi: {
        department: 'मधुमेह एवं हार्मोन रोग विभाग (एंडोक्रिनोलॉजी - Endocrinology)',
        specialist: 'डायबिटीज व हार्मोन विशेषज्ञ (Endocrinologist)',
        rationale: 'शुगर के स्तर को नियंत्रित रखने और थायरॉयड की सही खुराक तय करने के लिए एंडोक्रिनोलॉजिस्ट से सलाह लें।',
        advice: 'समय पर भोजन करें, रोजाना 30 मिनट टहलें और मीठी चीजों से परहेज करें।',
        doctorQuestion: 'डॉक्टर, मेरी शुगर की दवा दिल और गुर्दों की सुरक्षा के लिए कितनी अनुकूल है?',
      },
      bengali: {
        department: 'ডায়াবেটিস ও হরমোন রোগ বিভাগ (এন্ডোক্রিনোলজি - Endocrinology)',
        specialist: 'হরমোন ও ডায়াবেটিস বিশেষজ্ঞ (Endocrinologist)',
        rationale: 'রক্তে শর্করার মাত্রা নিয়ন্ত্রণ এবং থাইরয়েডের সঠিক চিকিৎসার জন্য এন্ডোক্রিনোলজিস্টের পরামর্শ প্রয়োজন।',
        advice: 'নিয়মিত পুষ্টিকর সুষম খাবার খান, প্রতিদিন ৩০ মিনিট হাঁটুন এবং প্রচুর জল পান করুন।',
        doctorQuestion: 'ডাক্তারবাবু, আমার সুগারের ওষুধ কি কিডনি ও হার্টকে সুরক্ষিত রাখতে যথাযথ?',
      },
    },
  },
  {
    id: 'ent',
    departmentName: 'ENT (Otorhinolaryngology - Ear, Nose, Throat)',
    specialistTitle: 'Consultant ENT Specialist / Otolaryngologist',
    symptomTriggers: ['throat', 'ear', 'sinus', 'tonsil', 'earache', 'hearing', 'tinnitus', 'nasal block', 'swallowing', 'hoarseness'],
    aliases: ['कान', 'गला', 'नाक', 'साइनस', 'ईएनटी', 'টনসিল', 'কান ব্যথা', 'নাক বন্ধ', 'গলা ব্যথা', 'ইএনটি'],
    clinicalRationale: 'Pharyngeal infection, persistent hoarseness, chronic sinusitis, or ear pain requires direct endoscopic ENT inspection to rule out deep space infections and structural lesions.',
    recommendedDiagnosticsToBring: [
      'Prior Audiogram (Hearing test) if ear ringing or hearing loss is present',
      'X-Ray Paranasal Sinuses (PNS) or CT Sinuses report',
      'Throat swab culture or allergy test results if previously taken',
    ],
    tailoredWellnessTips: [
      'Gargle with warm salt water (1/2 tsp salt in 1 cup warm water) 3-4 times daily for throat inflammation.',
      'Take gentle steam inhalation for 5-10 minutes to relieve congested sinus passages.',
      'Sip warm water with honey to lubricate vocal cords; avoid shouting or whispering excessively.',
      'Avoid inserting cotton buds or foreign objects into the ear canal.',
    ],
    suggestedConsultationQuestions: [
      'Doctor, is my sinus or throat inflammation viral, allergic, or bacterial requiring antibiotics?',
      'Could my ear fullness or ringing be linked to Eustachian tube dysfunction or cervical strain?',
      'Would nasal saline irrigations be safer for me than repetitive decongestant sprays?',
    ],
    redFlagThreshold: 'Inability to swallow saliva, difficulty opening mouth (trismus), neck swelling, or sudden unilateral hearing loss requires immediate emergency ENT evaluation.',
    vernacular: {
      hindi: {
        department: 'कान, नाक एवं गला रोग विभाग (ईएनटी - ENT)',
        specialist: 'ईएनटी विशेषज्ञ (ENT Specialist)',
        rationale: 'गले में लगातार खराश, कान में दर्द, सायनस की परेशानी या आवाज भारी होने पर ईएनटी विशेषज्ञ को दिखाएं।',
        advice: 'हल्के गुनगुने पानी में नमक डालकर गरारे करें, भाप लें और ठंडे पेय पदार्थों से दूर रहें।',
        doctorQuestion: 'डॉक्टर, क्या मेरे गले और सायनस का संक्रमण एलर्जी के कारण है या इसके लिए एंटीबायोटिक जरूरी है?',
      },
      bengali: {
        department: 'নাক, কান ও গলা রোগ বিভাগ (ইএনটি - ENT)',
        specialist: 'ইএনটি বিশেষজ্ঞ (ENT Specialist)',
        rationale: 'দীর্ঘস্থায়ী গলা ব্যথা, কানে ব্যথা বা সাইনাসের সমস্যার জন্য ইএনটি ডাক্তারের পরামর্শ নেওয়া দরকার।',
        advice: 'হালকা গরম জলে লবণ দিয়ে গার্গল করুন, ভাপ নিন এবং ঠান্ডা জল ও ধূমপান পরিহার করুন।',
        doctorQuestion: 'ডাক্তারবাবু, আমার এই সাইনাস বা কানের সমস্যা অ্যালার্জিজনিত নাকি ওষুধের প্রয়োজন?',
      },
    },
  },
  {
    id: 'nephrology',
    departmentName: 'Nephrology & Urology (Kidney & Urinary Tract)',
    specialistTitle: 'Consultant Nephrologist / Urologist',
    symptomTriggers: ['kidney', 'creatinine', 'urine', 'burning urination', 'proteinuria', 'kidney stone', 'flank pain', 'swollen ankles', 'foamy urine'],
    aliases: ['गुर्दा', 'किडनी', 'पेशाब में जलन', 'नेफ्रोलॉजी', 'কিডনি', 'প্রস্রাবে জ্বালা', 'নেফ্রোলজি', 'ইউরোলজি'],
    clinicalRationale: 'Elevated creatinine, proteinuria, recurrent flank pain, or lower urinary tract symptoms warrant nephrological evaluation to preserve glomerular filtration and renal parenchyma.',
    recommendedDiagnosticsToBring: [
      'Serum Creatinine, Blood Urea Nitrogen (BUN), and eGFR trends',
      'Urine Routine & Microscopy with Albumin/Creatinine ratio (ACR)',
      'Ultrasound of Kidneys, Ureters, and Bladder (KUB)',
      'List of all current medications, especially ACE-I, ARBs, and diuretics',
    ],
    tailoredWellnessTips: [
      'Drink 2 to 2.5 liters of clean water daily unless your cardiologist has prescribed a fluid restriction.',
      'Strictly avoid over-the-counter NSAID painkillers (Ibuprofen, Diclofenac) which cause acute kidney injury.',
      'Maintain dietary sodium below 2g/day to reduce renal filtration pressure.',
      'Monitor blood pressure strictly; hypertension accelerates renal decline.',
    ],
    suggestedConsultationQuestions: [
      'Doctor, what is my current kidney filtration stage (eGFR) and are any of my medications stressing my kidneys?',
      'Do my urine results show signs of protein leakage or microalbuminuria?',
      'What specific dietary protein and potassium guidelines should I follow for kidney protection?',
    ],
    redFlagThreshold: 'Total cessation of urination for >12 hours, severe intractable flank pain with fever and chills, or frank blood in urine warrants urgent emergency hospital admission.',
    vernacular: {
      hindi: {
        department: 'गुर्दा एवं मूत्र रोग विभाग (नेफ्रोलॉजी व यूरोलॉजी - Nephrology)',
        specialist: 'गुर्दा रोग विशेषज्ञ (Nephrologist / Urologist)',
        rationale: 'किडनी की कार्यक्षमता, क्रिएटिनिन या पेशाब में जलन की समस्या के लिए नेफ्रोलॉजिस्ट से परामर्श लें।',
        advice: 'पर्याप्त साफ पानी पिएं, बिना डॉक्टर की सलाह के पेनकिलर न लें और नमक सीमित रखें।',
        doctorQuestion: 'डॉक्टर, क्या मेरी कोई दवा मेरे गुर्दों पर दबाव डाल रही है और मेरा ईजीएफआर (eGFR) क्या है?',
      },
      bengali: {
        department: 'কিডনি ও মূত্রনালী রোগ বিভাগ (নেফ্রোলজি - Nephrology)',
        specialist: 'কিডনি বিশেষজ্ঞ (Nephrologist)',
        rationale: 'রক্তে ক্রিয়েটিনিন বৃদ্ধি, প্রস্রাবে জ্বালা বা কিডনির সুরক্ষার জন্য বিশেষজ্ঞের পরামর্শ নেওয়া উচিত।',
        advice: 'পর্যাপ্ত জল পান করুন, ব্যথানাশক পেইনকিলার এড়িয়ে চলুন এবং খাবারে লবণ কমান।',
        doctorQuestion: 'ডাক্তারবাবু, আমার প্রেসার বা অন্যান্য ওষুধ কি কিডনির জন্য সম্পূর্ণ নিরাপদ?',
      },
    },
  },
  {
    id: 'dermatology',
    departmentName: 'Dermatology (Skin & Allergies)',
    specialistTitle: 'Consultant Dermatologist',
    symptomTriggers: ['skin', 'rash', 'itching', 'allergy', 'eczema', 'psoriasis', 'hives', 'boil', 'blister', 'acne', 'red patches'],
    aliases: ['त्वचा', 'एलर्जी', 'खुजली', 'डर्मेटोलॉजी', 'ত্বক', 'চুলকানি', 'র‍্যাশ', 'ডার্মাটোলজি'],
    clinicalRationale: 'Cutaneous rashes, chronic pruritus, and inflammatory plaques require dermatological inspection to distinguish contact dermatitis, eczema, psoriasis, or systemic drug reactions.',
    recommendedDiagnosticsToBring: [
      'Photographs tracking rash evolution over days',
      'List of all topical creams, ointments, cosmetics, and bath soaps used',
      'List of recently initiated oral medications or antibiotics',
    ],
    tailoredWellnessTips: [
      'Apply bland, fragrance-free moisturizing lotions immediately after bathing while skin is still damp.',
      'Use lukewarm water for bathing; avoid hot water and harsh antibacterial soaps.',
      'Wear loose, breathable 100% cotton clothing to prevent friction and sweat irritation.',
      'Trim fingernails short to prevent skin excoriation and secondary bacterial infection.',
    ],
    suggestedConsultationQuestions: [
      'Doctor, is this rash an allergic reaction, eczema, or an adverse reaction to a medication I am taking?',
      'What is the safest non-steroidal soothing cream for daily symptom maintenance?',
      'Do I need an allergy patch test or skin scraping examination?',
    ],
    redFlagThreshold: 'Rapidly spreading rash with blistering skin detachment, high fever, or facial and mucosal (mouth/lips) swelling warrants immediate emergency intervention.',
    vernacular: {
      hindi: {
        department: 'त्वचा एवं एलर्जी रोग विभाग (डर्मेटोलॉजी - Dermatology)',
        specialist: 'त्वचा रोग विशेषज्ञ (Dermatologist)',
        rationale: 'त्वचा पर लाल चकत्ते, खुजली या एलर्जी के सही कारण और उपचार के लिए डर्मेटोलॉजिस्ट से सलाह लें।',
        advice: 'नहाने के बाद हल्का मॉइस्चराइजर लगाएं, सूती कपड़े पहनें और तेज साबुन का प्रयोग न करें।',
        doctorQuestion: 'डॉक्टर, क्या यह रैश किसी दवा या भोजन की एलर्जी से हुआ है और इसका सुरक्षित उपचार क्या है?',
      },
      bengali: {
        department: 'চর্ম ও এলার্জি রোগ বিভাগ (ডার্মাটোলজি - Dermatology)',
        specialist: 'চর্মরোগ বিশেষজ্ঞ (Dermatologist)',
        rationale: 'ত্বকে র‍্যাশ, চুলকানি বা প্রদাহের সঠিক নিরাময়ের জন্য চর্মরোগ বিশেষজ্ঞের পরামর্শ নেওয়া প্রয়োজন।',
        advice: 'সুতির ঢিলেঢালা পোশাক পরুন, মৃদু ময়েশ্চারাইজার ব্যবহার করুন এবং গরম জল দিয়ে স্নান এড়িয়ে চলুন।',
        doctorQuestion: 'ডাক্তারবাবু, এই চুলকানি বা র‍্যাশ কি কোনো ওষুধের পার্শ্বপ্রতিক্রিয়া নাকি অ্যালার্জির কারণে?',
      },
    },
  },
  {
    id: 'general_medicine',
    departmentName: 'General & Internal Medicine',
    specialistTitle: 'Consultant Physician / Internist',
    symptomTriggers: ['fever', 'weakness', 'fatigue', 'malaise', 'checkup', 'general doctor', 'unwell', 'routine check', 'tiredness', 'loss of appetite'],
    aliases: ['बुखार', 'कमजोरी', 'थकान', 'सामान्य चिकित्सक', 'জ্বর', 'দুর্বলতা', 'ক্লান্তি', 'মেডিসিন', 'ফিজিশিয়ান'],
    clinicalRationale: 'Nonspecific systemic symptoms like prolonged fatigue, low-grade fever, or general malaise require comprehensive internal medicine evaluation and baseline laboratory screening.',
    recommendedDiagnosticsToBring: [
      'Complete Blood Count (CBC) with ESR and CRP markers',
      'Basic Metabolic Panel (Serum Electrolytes, Fasting Glucose)',
      'Home temperature and blood pressure records',
      'Comprehensive list of all prescription and over-the-counter supplements',
    ],
    tailoredWellnessTips: [
      'Ensure adequate hydration with Oral Rehydration Salts (ORS) or warm water throughout the day.',
      'Prioritize 8 hours of uninterrupted nocturnal rest to allow immune recovery.',
      'Consume light, freshly cooked, easily digestible meals (warm soups, porridge, lentils).',
      'Monitor body temperature twice daily with an accurate digital thermometer.',
    ],
    suggestedConsultationQuestions: [
      'Doctor, what initial blood tests would best help clarify the cause of my persistent fatigue and fever?',
      'Could my generalized symptoms be an interaction between the multiple medicines I am currently prescribed?',
      'Are there preventive screenings or nutritional supplements you recommend for my age group?',
    ],
    redFlagThreshold: 'Persistent high fever >103°F unresponsive to antipyretics, altered mental state, severe shortness of breath, or inability to retain fluids requires immediate emergency care.',
    vernacular: {
      hindi: {
        department: 'सामान्य एवं आंतरिक चिकित्सा विभाग (इंटरनल मेडिसिन - General Medicine)',
        specialist: 'वरिष्ठ फिजिशियन (Consultant Physician)',
        rationale: 'लगातार बुखार, शारीरिक कमजोरी, थकान या सामान्य स्वास्थ्य जांच के लिए फिजिशियन से परामर्श लें।',
        advice: 'ओआरएस और गुनगुना पानी पिएं, पर्याप्त नींद लें और हल्का ताजा सुपाच्य भोजन करें।',
        doctorQuestion: 'डॉक्टर, मेरी लगातार कमजोरी का कारण जानने के लिए कौन-से बुनियादी ब्लड टेस्ट कराने चाहिए?',
      },
      bengali: {
        department: 'জেনারেল ও ইন্টারনাল মেডিসিন বিভাগ (General Medicine)',
        specialist: 'মেডিসিন বিশেষজ্ঞ (Consultant Physician)',
        rationale: 'জ্বর, শরীরে ক্লান্তি, দুর্বলতা বা সামগ্রিক শারীরিক সুস্থতার মূল্যায়নের জন্য মেডিসিন ডাক্তারের কাছে যান।',
        advice: 'পর্যাপ্ত বিশ্রাম নিন, ওআরএস ও উষ্ণ জল পান করুন এবং সহজপাচ্য পুষ্টিকর খাবার খান।',
        doctorQuestion: 'ডাক্তারবাবু, আমার দীর্ঘস্থায়ী দুর্বলতা ও ক্লান্তির কারণ নির্ণয়ে কী কী পরীক্ষা করানো উচিত?',
      },
    },
  },
];
