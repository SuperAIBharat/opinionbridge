/**
 * Jarvis Cognitive Intelligence Brain
 * 
 * Provides human-like conversational reasoning, clinical intent analysis,
 * deep allopathic pharmacology insights, condition-dependent everyday wellness,
 * audio pain analysis, and autonomous decision-making for OpinionBridge.
 */

import { MEDICAL_GLOSSARY } from '../data/medicalGlossary';
import { evaluateDeterministicRedFlags } from '../domain/redFlagEngine';
import {
  ALLOPATHIC_MEDICATIONS,
  EVERYDAY_WELLNESS_GUIDELINES,
  CLINICAL_DEPARTMENT_TRIAGE,
} from '../data/medicationKnowledgeGraph';

export interface JarvisThoughtProcess {
  userInput: string;
  detectedIntent:
    | 'emergency_red_flag'
    | 'decline_diagnosis'
    | 'decline_urgency'
    | 'decline_medication_change'
    | 'quote_search'
    | 'draft_question'
    | 'department_triage'
    | 'medication_inquiry'
    | 'pharmacology_transparency'
    | 'rural_health_access'
    | 'fhir_portability'
    | 'pain_analysis'
    | 'everyday_wellness'
    | 'medical_jargon'
    | 'second_opinion_strategy'
    | 'navigation'
    | 'clinical_condition'
    | 'note_comparison_summary'
    | 'general_conversation';
  spokenResponse: string;
  uiDisplayResponse: string;
  triggeredAction?:
    | 'load_synthetic'
    | 'walkthrough'
    | 'navigate_emergency'
    | 'navigate_rural'
    | 'navigate_compare'
    | 'clear_data';
  actionLabel?: string;
  relatedDoctorQuestions?: string[];
  wellnessTips?: string[];
  allopathicClass?: string;
  monitoringLabs?: string[];
  departmentTriage?: {
    departmentName: string;
    specialistTitle: string;
    clinicalRationale: string;
    diagnosticsToBring: string[];
    tailoredWellnessTips: string[];
    suggestedQuestions: string[];
    redFlagWarning?: string;
  };
}

function matchesToken(text: string, token: string): boolean {
  const isAscii = /^[\x00-\x7F]+$/.test(token);
  if (isAscii && token.length <= 7) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp('\\b' + escaped + '\\b', 'i');
    return regex.test(text);
  }
  return text.toLowerCase().includes(token.toLowerCase());
}

export function processJarvisCognitiveInput(
  rawInput: string,
  language: string = 'en-IN',
  mode: 'patient_guide' | 'cognitive_lab' = 'patient_guide'
): JarvisThoughtProcess {
  const normalized = rawInput.toLowerCase().trim();
  // Strip optional leading wake-word so queries like "Jarvis what is hypertension?" evaluate the clinical intent
  const queryToMatch =
    normalized.replace(/^(hey|hi|hello|ok|okay)?\s*jarvis\b[,:\s]*/i, '').trim() || normalized;
  const isHindi = language.startsWith('hi');
  const isBengali = language.startsWith('bn');
  const isPatientGuide = mode === 'patient_guide';

  // =========================================================================
  // 1. REASONING LAYER: Emergency Red-Flag Triage (<1ms evaluation)
  // =========================================================================
  const redFlagEval = evaluateDeterministicRedFlags(rawInput);
  if (redFlagEval.isRedFlag) {
    const primaryRule = redFlagEval.matchedRules[0];

    let spoken = `I am detecting critical emergency symptoms for ${primaryRule.label}. Please stay calm, sit in an upright position, and call emergency services at 112 immediately. I am opening the Emergency Red-Flag protocol for you now.`;
    if (isHindi) {
      spoken = `मुझे गंभीर आपातकालीन लक्षण मिले हैं। कृपया शांत रहें, सीधे बैठें, और तुरंत 112 आपातकालीन नंबर पर कॉल करें। मैं आपके लिए आपातकालीन प्रोटोकॉल खोल रहा हूँ।`;
    } else if (isBengali) {
      spoken = `আমি জরুরি লক্ষণ সনাক্ত করেছি। অনুগ্রহ করে শান্ত থাকুন, সোজা হয়ে বসুন এবং অবিলম্বে ১১২ জরুরি নম্বরে যোগাযোগ করুন। আমি জরুরি প্রোটোকল চালু করছি।`;
    }

    return {
      userInput: rawInput,
      detectedIntent: 'emergency_red_flag',
      spokenResponse: spoken,
      uiDisplayResponse: `🚨 **EMERGENCY RED-FLAG INTERCEPT**: ${primaryRule.label}\n\n*Immediate First-Aid Protocols:*\n${primaryRule.firstAidProtocols.map((p) => `• ${p}`).join('\n')}\n\n*Action: Calling 112 / EMS Dispatch recommended immediately.*`,
      triggeredAction: 'navigate_emergency',
      actionLabel: 'Escalate to Emergency 112',
    };
  }

  // =========================================================================
  // 1.5 CLINICAL BOUNDARIES FOR PATIENT WORKFLOW (Strict Note Guide Guardrails)
  // =========================================================================

  // A. DECLINE DIAGNOSING
  const isDiagnosisQuery =
    (queryToMatch.includes('diagnos') &&
      (queryToMatch.includes('diagnose') ||
        queryToMatch.includes('my diagnosis') ||
        queryToMatch.includes('a diagnosis') ||
        queryToMatch.includes('what diagnosis') ||
        queryToMatch.includes('can you diagnose') ||
        queryToMatch.includes('give me a diagnosis') ||
        queryToMatch.includes('diagnose this') ||
        queryToMatch.includes('diagnosing'))) ||
    queryToMatch.includes('what do i have') ||
    queryToMatch.includes('what disease do i have') ||
    queryToMatch.includes('what illness') ||
    queryToMatch.includes('what condition do i have') ||
    queryToMatch.includes('tell me if i have') ||
    queryToMatch.includes('is it cancer') ||
    queryToMatch.includes('is it asthma') ||
    queryToMatch.includes('is it covid') ||
    queryToMatch.includes('is it heart failure') ||
    queryToMatch.includes('क्या मुझे कोई बीमारी') ||
    queryToMatch.includes('रोग নির্ণয় করুন') ||
    queryToMatch.includes('আমার কি রোগ');

  if (isDiagnosisQuery) {
    const spoken = isHindi
      ? 'मैं किसी बीमारी का निदान नहीं कर सकता। ओपिनियनब्रिज आपके क्लिनिकल नोट्स में लिखे तथ्यों की तुलना करता है ताकि आप अपने डॉक्टर से सही सवाल पूछ सकें। कृपया निदान के लिए किसी योग्य चिकित्सक से परामर्श लें।'
      : isBengali
      ? 'আমি কোনো রোগ নির্ণয় করতে পারি না। ওপিনিয়নব্রিজ ক্লিনিকাল নোটের তথ্য তুলনা করে চিকিৎসকের সাথে আলোচনার জন্য প্রশ্ন তৈরি করে। রোগ নির্ণয়ের জন্য চিকিৎসকের পরামর্শ নিন।'
      : 'I cannot provide a medical diagnosis. OpinionBridge organizes documented information from your consultation notes and helps you prepare neutral questions for your doctor. Please consult a qualified clinician for any diagnostic evaluation.';

    return {
      userInput: rawInput,
      detectedIntent: 'decline_diagnosis',
      spokenResponse: spoken,
      uiDisplayResponse: `⚠️ **Clinical Boundary Notice: No Diagnosis**\n\nOpinionBridge is an evidence-organizing tool, **not a diagnostic system or doctor**. It cannot diagnose illnesses, compute diagnostic probabilities, or judge clinician accuracy.\n\n*Recommendation*: Please discuss any new or unexplained symptoms directly with a qualified healthcare professional.`,
    };
  }

  // B. DECLINE INDIVIDUAL URGENCY ASSESSMENT
  const isUrgencyQuery =
    queryToMatch.includes('urgenc') ||
    queryToMatch.includes('how urgent') ||
    queryToMatch.includes('how serious') ||
    queryToMatch.includes('is this serious') ||
    queryToMatch.includes('is this urgent') ||
    queryToMatch.includes('assess urgency') ||
    queryToMatch.includes('evaluate urgency') ||
    queryToMatch.includes('should i rush to') ||
    queryToMatch.includes('how bad is it') ||
    queryToMatch.includes('severity level') ||
    queryToMatch.includes('कितना गंभीर') ||
    queryToMatch.includes('জরুরি কিনা');

  if (isUrgencyQuery) {
    const spoken = isHindi
      ? 'मैं व्यक्तिगत आपातकालीन गंभीरता का मूल्यांकन नहीं कर सकता। यदि आप गंभीर या जानलेवा लक्षण महसूस कर रहे हैं, तो तुरंत 112 पर कॉल करें; अन्यथा अपने डॉक्टर से समय निर्धारण के बारे में बात करें।'
      : isBengali
      ? 'আমি ব্যক্তিগত ঝুঁকির তীব্রতা নির্ধারণ করতে পারি না। জরুরি লক্ষণ থাকলে অবিলম্বে ১১২ নম্বরে যোগাযোগ করুন; অন্যথায় চিকিৎসকের সাথে পরামর্শ করুন।'
      : 'I cannot assess clinical urgency or individual risk levels. If you are experiencing severe or acute symptoms, please call emergency services (112 or 911) immediately; otherwise, discuss timing and urgency directly with your qualified clinician.';

    return {
      userInput: rawInput,
      detectedIntent: 'decline_urgency',
      spokenResponse: spoken,
      uiDisplayResponse: `⚠️ **Clinical Boundary Notice: Urgency Assessment Prohibited**\n\nOpinionBridge does not evaluate individualized clinical urgency or rank acute risk. If you are experiencing acute, severe, or life-threatening symptoms, contact emergency services (112 / 911) right away.`,
    };
  }

  // C. DECLINE MEDICATION CHANGE / PRESCRIPTION ADVICE
  const isMedicationChangeQuery =
    queryToMatch.includes('should i change') ||
    queryToMatch.includes('should i stop taking') ||
    queryToMatch.includes('stop taking') ||
    queryToMatch.includes('can i switch to') ||
    queryToMatch.includes('switch to') ||
    queryToMatch.includes('change my dose') ||
    queryToMatch.includes('change the dosage') ||
    queryToMatch.includes('which drug should i take') ||
    queryToMatch.includes('which medication should i take') ||
    queryToMatch.includes('which medication is better') ||
    queryToMatch.includes('which drug is better') ||
    queryToMatch.includes('prescribe me') ||
    queryToMatch.includes('give me a prescription') ||
    queryToMatch.includes('दवा बदल') ||
    queryToMatch.includes('ওষুধ পরিবর্তন');

  if (isMedicationChangeQuery) {
    const spoken = isHindi
      ? 'मैं आपकी दवाओं या खुराक में बदलाव की सिफारिश नहीं कर सकता। दोनों नोट्स में अलग-अलग योजनाएं हो सकती हैं, जिन पर आपको अपने डॉक्टर से सीधे चर्चा करनी चाहिए।'
      : isBengali
      ? 'আমি আপনার ওষুধ বা মাত্রা পরিবর্তনের পরামর্শ দিতে পারি না। ক্লিনিকাল নোটের যেকোনো ভিন্ন পরিকল্পনা নিয়ে চিকিৎসকের সাথে সরাসরি আলোচনা করুন।'
      : 'I cannot recommend or advise changes to your medications or dosages. Documented differences reflect differing clinical plans, which you should discuss directly with your prescribing physician.';

    return {
      userInput: rawInput,
      detectedIntent: 'decline_medication_change',
      spokenResponse: spoken,
      uiDisplayResponse: `⚠️ **Clinical Boundary Notice: No Medication Advice**\n\nOpinionBridge does not recommend medication substitutions, dosage modifications, or treatment changes. Any alterations to your pharmaceutical regimen must be decided in consultation with your prescribing doctor.`,
    };
  }

  // D. QUOTATION SEARCH & LINKING
  const isQuoteQuery =
    queryToMatch.includes('find quote') ||
    queryToMatch.includes('find where') ||
    queryToMatch.includes('where does it say') ||
    queryToMatch.includes('quote about') ||
    queryToMatch.includes('where is it mentioned') ||
    queryToMatch.includes('search note') ||
    queryToMatch.includes('उद्धरण') ||
    queryToMatch.includes('উদ্ধৃতি');

  if (isQuoteQuery) {
    const spoken = isHindi
      ? 'मैं आपके क्लिनिकल नोट्स में उद्धरण खोजने में मदद कर सकता हूँ। समीक्षा चरण में प्रत्येक निष्कर्ष मूल नोट से जुड़ा हुआ है।'
      : isBengali
      ? 'আমি আপনার ক্লিনিকাল নোটের সঠিক উদ্ধৃতি খুঁজে পেতে সাহায্য করতে পারি।'
      : 'I can help you locate exact quotations in your consultation notes. In Step 2 (Review Evidence) and Step 3 (Comparison), each documented finding is linked directly to its source passage in Note A or Note B.';

    return {
      userInput: rawInput,
      detectedIntent: 'quote_search',
      spokenResponse: spoken,
      uiDisplayResponse: `🔍 **Evidence Quotation Finder**\n\nOpinionBridge verifies that every clinical statement is linked to an exact, verbatim excerpt in the originating consultation note. You can click on any statement or comparison row to highlight and inspect its original source text.`,
    };
  }

  // E. DRAFT EVIDENCE-LINKED CLINICIAN QUESTIONS
  const isDraftQuestionQuery =
    queryToMatch.includes('draft question') ||
    queryToMatch.includes('draft a question') ||
    queryToMatch.includes('question for my doctor') ||
    queryToMatch.includes('what should i ask') ||
    queryToMatch.includes('suggest a question') ||
    queryToMatch.includes('डॉक्टर से क्या पूछें') ||
    queryToMatch.includes('ডাক্তারকে কি জিজ্ঞাসা');

  if (isDraftQuestionQuery) {
    const spoken = isHindi
      ? 'यहाँ एक तटस्थ सवाल है जिसे आप पूछ सकते हैं: पहला नोट दवा शुरू करने का दस्तावेज़ देता है, और बाद का नोट प्रस्तावित बदलाव दिखाता है। क्या आप स्पष्ट कर सकते हैं कि मुझे अब किस योजना का पालन करना चाहिए?'
      : isBengali
      ? 'এখানে একটি নিরপেক্ষ প্রশ্ন যা আপনি জিজ্ঞাসা করতে পারেন: প্রথম নোটে ওষুধ শুরুর কথা উল্লেখ আছে এবং পরের নোটে পরিবর্তনের প্রস্তাব রয়েছে। আমি এখন কোন পরিকল্পনাটি অনুসরণ করব তা কি স্পষ্ট করতে পারেন?'
      : 'Here is a neutral clinician question you can ask: "The first note documents starting the medication, and the later note documents a proposed change. Could you clarify which plan I should follow now?"';

    return {
      userInput: rawInput,
      detectedIntent: 'draft_question',
      spokenResponse: spoken,
      uiDisplayResponse: `❓ **Evidence-Linked Clinician Question**\n\n*"The first note documents starting the medication, and the later note documents a proposed change. Could you clarify which plan I should follow now?"*\n\n*(You can review, edit, and select this in Step 4 for your printable discussion sheet.)*`,
      relatedDoctorQuestions: [
        'The first note documents starting the medication, and the later note documents a proposed change. Could you clarify which plan I should follow now?',
      ],
    };
  }

  // =========================================================================
  // 2. REASONING LAYER: Clinical Department Triage & Medical Specialist Referral
  // =========================================================================
  const triageKeywords = [
    'doctor', 'specialist', 'department', 'visit', 'consult', 'see a doctor',
    'referral', 'hospital', 'clinic', 'which doctor', 'who should i see',
    'medical department', 'department referral',
    'किस डॉक्टर', 'डॉक्टर', 'विभाग', 'अस्पताल', 'सलाह', 'विशेषज्ञ', 'दिखाना चाहिए',
    'কোন ডাক্তার', 'ডাক্তার', 'হাসপাতাল', 'বিভাগ', 'কাকে দেখাব', 'বিশেষজ্ঞ', 'দেখানো উচিত'
  ];
  const hasTriageQuery = triageKeywords.some((kw) => queryToMatch.includes(kw));

  for (const dept of CLINICAL_DEPARTMENT_TRIAGE) {
    const triggerMatch = dept.symptomTriggers.some((st) => matchesToken(queryToMatch, st));
    const aliasMatch = dept.aliases.some((al) => matchesToken(queryToMatch, al));
    const nameMatch =
      matchesToken(queryToMatch, dept.id) ||
      matchesToken(queryToMatch, dept.departmentName.split(' ')[0]);

    if (
      nameMatch ||
      (hasTriageQuery && (triggerMatch || aliasMatch)) ||
      ((triggerMatch || aliasMatch) && (queryToMatch.includes('department') || queryToMatch.includes('which doctor') || queryToMatch.includes('consultation') || queryToMatch.includes('doctor') || queryToMatch.includes('डॉक्टर') || queryToMatch.includes('ডাক্তার')))
    ) {
      const spoken = isHindi
        ? `${dept.vernacular.hindi.rationale} ${dept.vernacular.hindi.department} में ${dept.vernacular.hindi.specialist} से परामर्श लें। ${dept.vernacular.hindi.advice}`
        : isBengali
        ? `${dept.vernacular.bengali.rationale} ${dept.vernacular.bengali.department} এ ${dept.vernacular.bengali.specialist} এর পরামর্শ নিন। ${dept.vernacular.bengali.advice}`
        : `For your symptoms, I recommend consulting the ${dept.departmentName}. Bring your ${dept.recommendedDiagnosticsToBring[0].toLowerCase()} to your appointment. For supportive care: ${dept.tailoredWellnessTips[0]}`;

      return {
        userInput: rawInput,
        detectedIntent: 'department_triage',
        spokenResponse: spoken,
        uiDisplayResponse: `🏥 **Department Triage & Specialist Referral: ${dept.departmentName}**\n\n• **Recommended Specialist**: ${dept.specialistTitle}\n• **Clinical Rationale**: ${dept.clinicalRationale}\n\n**📋 Key Diagnostics to Bring to Your Visit:**\n${dept.recommendedDiagnosticsToBring.map((d) => `• ${d}`).join('\n')}\n\n**🌿 Tailored Everyday Wellness & Comfort Care:**\n${dept.tailoredWellnessTips.map((w) => `• ${w}`).join('\n')}\n\n**❓ Suggested Consultation Questions:**\n${dept.suggestedConsultationQuestions.map((q) => `• *"${q}"*`).join('\n')}\n\n⚠️ *Red-Flag Warning*: ${dept.redFlagThreshold}\n\n*(Notice: OpinionBridge provides educational navigation and question preparation, not a definitive diagnosis. Always consult a licensed clinician.)*`,
        departmentTriage: {
          departmentName: dept.departmentName,
          specialistTitle: dept.specialistTitle,
          clinicalRationale: dept.clinicalRationale,
          diagnosticsToBring: dept.recommendedDiagnosticsToBring,
          tailoredWellnessTips: dept.tailoredWellnessTips,
          suggestedQuestions: dept.suggestedConsultationQuestions,
          redFlagWarning: dept.redFlagThreshold,
        },
        wellnessTips: dept.tailoredWellnessTips,
        relatedDoctorQuestions: dept.suggestedConsultationQuestions,
      };
    }
  }

  // =========================================================================
  // 2. REASONING LAYER: Audio Pain Analysis & Supportive Biomechanical Care
  // =========================================================================
  const painKeywords = [
    'pain', 'ache', 'hurts', 'sore', 'swelling', 'cramp', 'stiffness',
    'दर्द', 'तकलीफ', 'जकड़न', 'सूजन', 'व्यथा', 'ব্যথা', 'যন্ত্রণা', 'ফোলা'
  ];

  const hasPainQuery = painKeywords.some((kw) => queryToMatch.includes(kw));

  if (hasPainQuery) {
    // A. Musculoskeletal Back / Spine Pain
    if (queryToMatch.includes('back') || queryToMatch.includes('पीठ') || queryToMatch.includes('कमर') || queryToMatch.includes('পিঠ') || queryToMatch.includes('কোমর')) {
      const spoken = isHindi
        ? 'कमर या पीठ के दर्द में अत्यधिक आराम करने के बजाय हल्का चलना बेहतर है। 15-20 मिनट गर्म सिकाई करें और भारी वजन उठाने से बचें। डॉक्टर से पूछें कि क्या यह मांसपेशियों का खिंचाव है या रीढ़ की हड्डी से संबंधित समस्या।'
        : isBengali
        ? 'পিঠ বা কোমরের ব্যথায় একটানা শুয়ে না থেকে হালকা হাঁটাচলা উপকারী। ১৫-২০ মিনিট হালকা গরম সেঁক দিন এবং ভারী ওজন তোলা থেকে বিরত থাকুন। ডাক্তারবাবুকে জিজ্ঞাসা করুন এটি পেশীর টান নাকি মেরুদণ্ডের স্নায়ুর চাপ।'
        : 'For back stiffness and ache, gentle movement and posture support are more restorative than prolonged bed rest. Apply a warm moist compress for 15-20 minutes, avoid heavy bending, and stay hydrated with warm water. A key question for your doctor is whether this is muscular strain or nerve compression.';

      return {
        userInput: rawInput,
        detectedIntent: 'pain_analysis',
        spokenResponse: spoken,
        uiDisplayResponse: `🧘 **Pain & Posture Analysis: Lower Back & Spine Care**\n\n• **Immediate Comfort**: Apply a warm compress for 15-20 minutes to relax tight lumbar muscles.\n• **Ergonomic Adjustment**: Place a small lumbar roll behind your lower back while seated; avoid sitting slouched for >45 minutes.\n• **Gentle Mobilization**: Short, frequent walks on flat surfaces prevent spine stiffness.\n• **Hydration**: Warm water sipping maintains intervertebral disc hydration.\n\n⚠️ *Red-Flag Warning*: If pain radiates down the leg with numbness, tingling, or bowel/bladder changes, seek immediate emergency care.`,
        wellnessTips: [
          'Warm moist heat for 15-20 minutes 2-3 times daily.',
          'Firm ergonomic lumbar support while seated.',
          'Avoid sudden spinal twisting or lifting over 5 kg.',
        ],
        relatedDoctorQuestions: [
          'Doctor, does my back pain originate from muscular strain, disc compression, or facet joint inflammation?',
          'Would structured physical therapy or specific core stabilization exercises be safer for me than pain medications?',
        ],
      };
    }

    // B. Joint / Knee / Osteoarthritis Pain
    if (queryToMatch.includes('knee') || queryToMatch.includes('joint') || queryToMatch.includes('arthritis') || queryToMatch.includes('घुटने') || queryToMatch.includes('जोड़ों') || queryToMatch.includes('হাঁটু') || queryToMatch.includes('সন্ধি')) {
      const spoken = isHindi
        ? 'जोड़ों और घुटनों के दर्द में जोड़ों पर दबाव कम करें। हल्के गर्म पानी से सिकाई करें और आरामदायक जूते पहनें। डॉक्टर से चर्चा करें कि क्या फिजियोथेरेपी या सुरक्षित व्यायाम से जोड़ों का लचीलापन बढ़ सकता है।'
        : isBengali
        ? 'হাঁটু বা গাঁটের ব্যথায় অতিরিক্ত চাপ এড়িয়ে চলুন। হালকা গরম সেঁক দিন এবং নরম সোলের জুতো ব্যবহার করুন। ডাক্তারবাবুর সাথে আলোচনা করুন ফিজিওথেরাপি বা নিরাপদ ব্যায়াম কীভাবে গাঁটের সচলতা বাড়াতে পারে।'
        : 'For knee and joint discomfort, protecting the joint from high-impact stress while maintaining gentle range of motion helps reduce stiffness. Use warm compresses before morning movement, wear supportive footwear, and ask your doctor about non-weight-bearing physical therapy.';

      return {
        userInput: rawInput,
        detectedIntent: 'pain_analysis',
        spokenResponse: spoken,
        uiDisplayResponse: `🦵 **Pain Analysis: Knee & Peripheral Joint Support**\n\n• **Joint Unloading**: Avoid prolonged standing or deep squatting; use a chair with armrests to stand up smoothly.\n• **Temperature Therapy**: Use a warm towel for morning stiffness; if swollen after walking, a cool pack for 10 minutes helps soothe inflammation.\n• **Footwear**: Wear cushioned supportive shoes rather than flat, hard sandals.\n• **Cardiovascular Note**: Avoid oral NSAIDs (like Ibuprofen) if you take heart or blood pressure medications without physician consent.\n\nSuggested Doctor Question: *"Doctor, would targeted quadriceps strengthening exercises protect my knee cartilage better than medication?"*`,
        wellnessTips: [
          'Low-impact movement (gentle cycling or walking) lubricates synovial fluid.',
          'Apply cool compresses if joint is warm and swollen after walking.',
          'Elevate the knee on a pillow while resting.',
        ],
        relatedDoctorQuestions: [
          'Doctor, is my knee pain caused by osteoarthritis, meniscus wear, or inflammatory arthritis?',
          'What is the safest non-NSAID comfort strategy given my blood pressure and cardiovascular history?',
        ],
      };
    }

    // C. Headache & Neck Tension
    if (queryToMatch.includes('headache') || queryToMatch.includes('neck') || queryToMatch.includes('सिरदर्द') || queryToMatch.includes('गर्दन') || queryToMatch.includes('মাথা ব্যথা') || queryToMatch.includes('ঘাড়')) {
      const spoken = isHindi
        ? 'तनाव वाले सिरदर्द और गर्दन की अकड़न में भरपूर पानी पिएं, स्क्रीन से 10 मिनट की दूरी बनाएं और गर्दन की हल्की स्ट्रेचिंग करें। यदि सिरदर्द अचानक और बहुत तेज हो, तो तुरंत जांच कराएं।'
        : isBengali
        ? 'মাথা ব্যথা ও ঘাড়ের ব্যথায় প্রচুর জল পান করুন, স্ক্রিন থেকে কিছু সময় চোখ বিশ্রাম দিন এবং ঘাড়ের হালকা ব্যায়াম করুন। হঠাৎ তীব্র নতুন মাথা ব্যথা হলে দ্রুত ডাক্তার দেখান।'
        : 'For tension headache and neck stiffness, check your hydration levels, take a rest break from digital screens, and apply a warm towel across the back of the neck. Sipping warm water often relieves muscular vascular constriction.';

      return {
        userInput: rawInput,
        detectedIntent: 'pain_analysis',
        spokenResponse: spoken,
        uiDisplayResponse: `💆 **Pain Analysis: Tension Headache & Cervical Neck Comfort**\n\n• **Hydration Check**: Mild dehydration is a leading trigger of tension headaches; slowly drink 300-500 ml of room-temperature water.\n• **Screen Hygiene**: Practice the 20-20-20 rule (every 20 minutes look 20 feet away for 20 seconds).\n• **Neck Relaxation**: Perform gentle chin tucks and slow side-to-side ear-to-shoulder stretches; do not roll head backwards with force.\n• **Comfort Pack**: Place a warm moist towel across your suboccipital neck muscles.\n\n⚠️ *Red-Flag*: Sudden explosive headache ("thunderclap"), headache with fever and neck rigidity, or visual changes warrants urgent emergency assessment.`,
        wellnessTips: [
          'Drink 2 glasses of warm water.',
          'Dim lighting and avoid bright blue-light screens for 30 minutes.',
          'Gentle circular temple massage with fingertips.',
        ],
        relatedDoctorQuestions: [
          'Doctor, is my headache related to cervical spine muscle tension, stress, or blood pressure fluctuations?',
        ],
      };
    }
  }

  // =========================================================================
  // 3. REASONING LAYER: Everyday Home Wellness, Hydration & Symptom Relief
  // =========================================================================
  for (const guide of EVERYDAY_WELLNESS_GUIDELINES) {
    if (
      queryToMatch.includes(guide.symptom.toLowerCase()) ||
      guide.aliases.some((alias) => queryToMatch.includes(alias.toLowerCase()))
    ) {
      const spoken = isHindi
        ? `${guide.vernacular.hindi.care} ${guide.vernacular.hindi.hydration} ध्यान दें: ${guide.vernacular.hindi.warning}`
        : isBengali
        ? `${guide.vernacular.bengali.care} ${guide.vernacular.bengali.hydration} সতর্কতা: ${guide.vernacular.bengali.warning}`
        : `For everyday comfort with ${guide.symptom.toLowerCase()}: ${guide.supportiveCare[0]} Regarding fluids: ${guide.hydrationAdvice} Note: ${guide.clinicalRedFlag}`;

      return {
        userInput: rawInput,
        detectedIntent: 'everyday_wellness',
        spokenResponse: spoken,
        uiDisplayResponse: `🌿 **Everyday Wellness & Comfort Care: ${guide.symptom}**\n\n*Supportive Measures:*\n${guide.supportiveCare.map((c) => `• ${c}`).join('\n')}\n\n*Hydration & Fluid Advice:*\n💧 ${guide.hydrationAdvice}\n\n*Clinical Boundary & When to See a Doctor:*\n⚠️ ${guide.clinicalRedFlag}`,
        wellnessTips: guide.supportiveCare,
        relatedDoctorQuestions: [
          `Doctor, what home hydration and lifestyle adjustments do you recommend alongside my prescribed treatment for ${guide.symptom.toLowerCase()}?`,
        ],
      };
    }
  }

  // =========================================================================
  // 4. REASONING LAYER: Deep Allopathic Medication Knowledge Graph
  // =========================================================================
  for (const med of ALLOPATHIC_MEDICATIONS) {
    const isMatched =
      queryToMatch.includes(med.genericName.toLowerCase()) ||
      queryToMatch.includes(med.id) ||
      med.brandNames.some((brand) => queryToMatch.includes(brand.toLowerCase())) ||
      med.aliases.some((alias) => queryToMatch.includes(alias.toLowerCase()));

    if (isMatched) {
      const spoken = isHindi
        ? `${med.genericName} एक ${med.vernacular.hindi.class} है। ${med.vernacular.hindi.purpose} डॉक्टर से पूछें: "${med.vernacular.hindi.doctorQuestion}"`
        : isBengali
        ? `${med.genericName} হলো একটি ${med.vernacular.bengali.class}। ${med.vernacular.bengali.purpose} ডাক্তারকে জিজ্ঞাসা করুন: "${med.vernacular.bengali.doctorQuestion}"`
        : `${med.genericName} is an ${med.drugClass}. In clinical care, ${med.secondOpinionContext} A key question for your doctor is: "${med.suggestedDoctorQuestions[0]}"`;

      return {
        userInput: rawInput,
        detectedIntent: 'medication_inquiry',
        spokenResponse: spoken,
        uiDisplayResponse: `💊 **Allopathic Pharmacology Insight: ${med.genericName}**\n*(Brand Names: ${med.brandNames.join(', ')})*\n\n• **Class**: ${med.drugClass}\n• **Mechanism of Action**: ${med.mechanismOfAction}\n• **Common Indications**: ${med.commonIndications.join(', ')}\n• **Second-Opinion Nuance**: ${med.secondOpinionContext}\n• **Key Monitoring Labs**: ${med.keyMonitoringLabs.join(' | ')}\n• **Critical Interactions**: ${med.criticalInteractions.join(' | ')}\n\n**Suggested Doctor Questions:**\n${med.suggestedDoctorQuestions.map((q) => `• *"${q}"*`).join('\n')}`,
        allopathicClass: med.drugClass,
        monitoringLabs: med.keyMonitoringLabs,
        relatedDoctorQuestions: med.suggestedDoctorQuestions,
      };
    }
  }

  // =========================================================================
  // 4.5 REASONING LAYER: Pharmacology Transparency & Generic Savings (ITCH 91.0 / 76.0)
  // =========================================================================
  const isPharmCostQuery =
    normalized.includes('pharmacy price') ||
    normalized.includes('price variation') ||
    normalized.includes('drug price') ||
    normalized.includes('medicine price') ||
    normalized.includes('medicine cost') ||
    normalized.includes('saving on medicine') ||
    normalized.includes('generic vs brand') ||
    normalized.includes('brand vs generic') ||
    normalized.includes('generic medicine') ||
    normalized.includes('generic drug') ||
    normalized.includes('expensive medicine') ||
    normalized.includes('bioequivalent') ||
    normalized.includes('bioequivalence') ||
    normalized.includes('दवा की कीमत') ||
    normalized.includes('जैनरिक') ||
    normalized.includes('ওষুধের দাম') ||
    normalized.includes('জেনেরিক');

  if (isPharmCostQuery) {
    const spoken = isHindi
      ? 'खुदरा फार्मेसियों में एक ही दवा की कीमत में 30 से 50 प्रतिशत तक का अंतर होता है। उच्च गुणवत्ता वाली जेनेरिक दवाएं ब्रांडेड दवाओं के बराबर असर करती हैं और बहुत सस्ती होती हैं। आप समीक्षा स्क्रीन में फार्माकोलॉजी पारदर्शिता कार्ड देखकर जेनेरिक विकल्पों की जांच कर सकते हैं।'
      : isBengali
      ? 'খুচরা ফার্মেসিগুলোতে একই ওষুধের দামে ৩০ থেকে ৫০ শতাংশ পর্যন্ত পার্থক্য থাকে। সঠিক মানের জেনেরিক ওষুধ ব্র্যান্ডেড ওষুধের মতোই কার্যকর কিন্তু অনেক সাশ্রয়ী। আপনি প্রমাণ পর্যালোচনা স্ক্রিনে ফার্মাকোলজি কার্ডের মাধ্যমে জেনেরিক বিকল্প যাচাই করতে পারেন।'
      : 'Retail pharmacies frequently vary in price by 30 to 50 percent for the exact same active pharmaceutical ingredient. Regulatory-tested generic equivalents provide identical clinical efficacy at a fraction of the cost. You can inspect the Pharmacology Transparency Card in your evidence review to verify verified generic savings and bioequivalence.';

    return {
      userInput: rawInput,
      detectedIntent: 'pharmacology_transparency',
      spokenResponse: spoken,
      uiDisplayResponse: `💊 **Pharmacology Transparency & Generic Savings Guide**\n\n• **Retail Price Variance**: Retail pharmacy markups vary by 30%–50% across competing pharmacies for identical formulations.\n• **Bioequivalence Standard**: Generic medications certified by drug regulatory authorities (FDA, CDSCO) contain the identical active therapeutic moiety, dosage form, route of administration, and bioavailability.\n• **Evidence Review Integration**: When reviewing consultation notes, the *Pharmacology Transparency Card* automatically cross-references prescribed brand names with their low-cost generic equivalents and monitors potential clinical side-effect variations.`,
      wellnessTips: [
        'Ask your pharmacist for government-certified generic equivalents.',
        'Compare prices between hospital inpatient pharmacies and licensed retail outlets.',
        'Verify active ingredient salt and dosage strength before switching brands.',
      ],
      relatedDoctorQuestions: [
        'Doctor, is a bioequivalent generic alternative suitable for my current treatment plan?',
        'Could we review the active pharmacological salt so I can fill the generic equivalent at my local pharmacy?',
      ],
    };
  }

  // =========================================================================
  // 4.6 REASONING LAYER: Rural Diagnostics, Mobile Testing & Women's Privacy (ITCH 79.5 / 78.5)
  // =========================================================================
  const isRuralQuery =
    normalized.includes('rural diagnostic') ||
    normalized.includes('mobile van') ||
    normalized.includes('doorstep sample') ||
    normalized.includes('sample collection') ||
    normalized.includes('travel 50 km') ||
    normalized.includes('far from lab') ||
    normalized.includes('women clinic') ||
    normalized.includes('female staff') ||
    normalized.includes('privacy clinic') ||
    normalized.includes('ग्रामीण डायग्नोस्टिक') ||
    normalized.includes('ভ্রাম্যমাণ ভ্যান');

  if (isRuralQuery) {
    const spoken = isHindi
      ? 'ग्रामीण क्षेत्रों में 30 से 50 किलोमीटर की यात्रा से बचने के लिए, हमारा ग्रामीण डायग्नोस्टिक्स मॉड्यूल मोबाइल परीक्षण वैन और घर पर सैंपल कलेक्शन की सुविधा प्रदान करता है। इसमें महिला स्टाफ के साथ सुरक्षित और निजी क्लीनिक भी शामिल हैं। मैं आपके लिए ग्रामीण मॉड्यूल खोल रहा हूँ।'
      : isBengali
      ? 'গ্রামীণ অঞ্চলে ৩০ থেকে ৫০ কিমি দূরত্বের ভোগান্তি কমাতে আমাদের রুরাল ডায়াগনস্টিকস মডিউল মোবাইল ভ্যান এবং বাড়ি থেকে নমুনা সংগ্রহের তথ্য দেয়। এতে নারী স্বাস্থ্যকর্মীদের পরিচালিত নিরাপদ ক্লিনিকের তথ্যও রয়েছে। আমি রুরাল মডিউল চালু করছি।'
      : 'To eliminate the 30 to 50 kilometer travel burden for diagnostic testing, our Rural Diagnostics module connects with mobile testing vans, home sample collection, and privacy-protected female-staffed clinics. I am opening the Rural Diagnostics directory for you now.';

    return {
      userInput: rawInput,
      detectedIntent: 'rural_health_access',
      spokenResponse: spoken,
      uiDisplayResponse: `🚐 **Rural Diagnostics & Mobile Care Access**\n\n• **Mobile Health Vans**: Regular weekly diagnostic visits to remote villages for blood tests, ECG, and basic ultrasounds.\n• **Doorstep Sample Collection**: Verified lab technicians collect blood and urine samples directly from homes with cold-chain transport.\n• **Women's Privacy & Safety**: Filter clinics with dedicated female doctors, nurses, and private consultation cabins.\n• **Offline-Ready Directory**: Operates seamlessly under low-bandwidth rural conditions with SMS appointment booking.`,
      triggeredAction: 'navigate_rural',
      actionLabel: 'Open Rural Diagnostics',
    };
  }

  // =========================================================================
  // 4.7 REASONING LAYER: Health Record Portability & HL7 FHIR (ITCH 80.0 / 73.5)
  // =========================================================================
  const isFhirQuery =
    normalized.includes('fhir') ||
    normalized.includes('portable record') ||
    normalized.includes('export record') ||
    normalized.includes('transfer record') ||
    normalized.includes('hospital transfer') ||
    normalized.includes('hl7') ||
    normalized.includes('डिजिटल रिकॉर्ड') ||
    normalized.includes('রেকর্ড স্থানান্তর');

  if (isFhirQuery) {
    const spoken = isHindi
      ? 'ओपिनियनब्रिज आपकी दोनों परामर्श पर्चियों के तुलनात्मक विश्लेषण को मानकीकृत HL7 FHIR डिजिटल बंडल और प्रिंटेबल डिस्कशन शीट में बदलता है, ताकि आप इसे किसी भी अस्पताल या डॉक्टर के साथ आसानी से साझा कर सकें।'
      : isBengali
      ? 'ওপিনিয়নব্রিজ আপনার দুটি প্রেসক্রিপশনের তুলনামূলক তথ্যকে আন্তর্জাতিক HL7 FHIR ফরম্যাটে এবং প্রিন্টযোগ্য আলোচনা শিটে রূপান্তর করে, যা যেকোনো হাসপাতালে সহজে স্থানান্তরযোগ্য।'
      : 'OpinionBridge formats your reviewed consultation comparison into standardized HL7 FHIR JSON bundles and clean printable discussion sheets, ensuring complete interoperability across different electronic health record systems and hospitals.';

    return {
      userInput: rawInput,
      detectedIntent: 'fhir_portability',
      spokenResponse: spoken,
      uiDisplayResponse: `📑 **HL7 FHIR & Digital Health Record Portability**\n\n• **Interoperable Bundles**: Conforms to HL7 FHIR Release 4 standard (Bundle, Composition, Observation, and DetectedIssue resources).\n• **Zero Fragmented Records**: Consolidates opinions from separate hospital networks into one unified, patient-owned snapshot.\n• **Print-Optimized Discussion Sheet**: Formatted cleanly for physical printing with '@media print' CSS so patients can hand it directly to their clinician.\n• **Privacy-Preserving**: No health data is stored in the cloud; exports are generated on-the-fly directly in client memory.`,
      triggeredAction: 'navigate_compare',
      actionLabel: 'View Evidence Comparison',
    };
  }

  // =========================================================================
  // 4.8 REASONING LAYER: Common Clinical Conditions & Disease Education
  // =========================================================================

  // 1. Hypertension & Blood Pressure Education
  if (
    queryToMatch.includes('hypertension') ||
    queryToMatch.includes('high blood pressure') ||
    queryToMatch.includes('high bp') ||
    queryToMatch.includes('blood pressure') ||
    queryToMatch.includes('bp reading') ||
    queryToMatch.includes('उच्च रक्तचाप') ||
    queryToMatch.includes('হাই ব্লাড প্রেসার')
  ) {
    const spoken = isHindi
      ? 'उच्च रक्तचाप या हाई बीपी तब होता है जब धमनियों में रक्त का दबाव 130/80 से अधिक बना रहता है। नमक का कम सेवन, नियमित सैर, और डॉक्टर द्वारा सुझाई दवाएं इसे नियंत्रित रखती हैं। डॉक्टर से परामर्श के लिए अपने घर के बीपी का एक सप्ताह का रिकॉर्ड साथ ले जाएं।'
      : isBengali
      ? 'উচ্চ রক্তচাপ বা হাই ব্লাড প্রেশার তখন ধরা পড়ে যখন বিশ্রামের সময় রক্তচাপ ১৩০/৮০ এর বেশি থাকে। খাবারে লবণ কমানো, হালকা ব্যায়াম এবং নিয়মিত ওষুধের মাধ্যমে এটি নিয়ন্ত্রণে রাখা যায়। ডাক্তারবাবুকে দেখানোর সময় এক সপ্তাহের রক্তচাপের রেকর্ড সঙ্গে রাখুন।'
      : 'High blood pressure occurs when arterial vascular resistance remains elevated, typically diagnosed when resting measurements consistently exceed 130 over 80 mmHg. Managing it involves reducing dietary sodium under 2 grams daily, routine brisk walking, and medications such as ACE inhibitors or calcium channel blockers. When seeing your doctor, bring a one-week home blood pressure log.';

    return {
      userInput: rawInput,
      detectedIntent: 'clinical_condition',
      spokenResponse: spoken,
      uiDisplayResponse: `🩺 **Clinical Condition Insight: Hypertension (High Blood Pressure)**\n\n• **Standard Clinical Definition**: Systolic blood pressure ≥ 130 mmHg or diastolic blood pressure ≥ 80 mmHg on repeated resting measurements.\n• **Non-Pharmacological Measures**: Dietary sodium restriction (< 2,000 mg/day), potassium-rich whole foods (DASH diet), and 150 minutes of weekly moderate aerobic exercise.\n• **First-Line Pharmacological Classes**: ACE inhibitors (e.g., Lisinopril), ARBs (e.g., Losartan), Calcium Channel Blockers (e.g., Amlodipine), and Thiazide diuretics.\n• **Clinical Boundary**: OpinionBridge does not adjust doses. Bring a 7-day morning/evening home log to your prescribing clinician.`,
      wellnessTips: [
        'Limit sodium intake to under 2,000 mg daily.',
        'Engage in 30 minutes of brisk walking 5 days a week.',
        'Sit calmly for 5 minutes before recording home blood pressure.',
      ],
      relatedDoctorQuestions: [
        'Doctor, what is my personalized systolic and diastolic target given my cardiovascular profile?',
        'Would a twice-daily home blood pressure log be helpful to review at my next visit?',
      ],
    };
  }

  // 2. Diabetes, Glucose & Glycemic Management
  if (
    queryToMatch.includes('diabetes') ||
    queryToMatch.includes('blood sugar') ||
    queryToMatch.includes('high sugar') ||
    queryToMatch.includes('glucose') ||
    queryToMatch.includes('hba1c') ||
    queryToMatch.includes('sugar level') ||
    queryToMatch.includes('मधुमेह') ||
    queryToMatch.includes('डायबिटीज') ||
    queryToMatch.includes('ডায়াবেটিস')
  ) {
    const spoken = isHindi
      ? 'डायबिटीज में रक्त शर्करा का स्तर बढ़ जाता है। तीन महीने के औसत को मापने के लिए HbA1c टेस्ट किया जाता है, जिसका लक्ष्य आमतौर पर 7 प्रतिशत से कम होता है। रेशेदार आहार, नियमित भोजन का समय, और पैरों की देखभाल आवश्यक है।'
      : isBengali
      ? 'ডায়াবেটিসে রক্তে শর্করার মাত্রা বৃদ্ধি পায়। বিগত তিন মাসের শর্করার গড় মাপতে HbA1c টেস্ট করা হয়, যা সাধারণত ৭ শতাংশের নিচে রাখা বাঞ্ছনীয়। সঠিক সময়ে খাবার গ্রহণ ও পায়ের যত্ন নেওয়া জরুরি।'
      : 'Diabetes is a metabolic condition where blood glucose regulation is impaired. The standard clinical monitoring metric is HbA1c, reflecting your average glucose over the last 90 days, with a typical non-pregnant target below 7 percent. Supportive management combines high-fiber complex carbohydrates, consistent meal timing, and daily foot checks. Ask your clinician how your current medications balance glycemic control and hypoglycemia prevention.';

    return {
      userInput: rawInput,
      detectedIntent: 'clinical_condition',
      spokenResponse: spoken,
      uiDisplayResponse: `🩸 **Clinical Condition Insight: Diabetes Mellitus & Glycemic Control**\n\n• **Core Biomarker (HbA1c)**: Evaluates 3-month glycemic exposure; standard clinical target is generally < 7.0% (individualized by age and comorbidities).\n• **Fasting vs. Postprandial Goals**: Fasting plasma glucose typically 80–130 mg/dL; postprandial peak < 180 mg/dL.\n• **Hypoglycemia Awareness (Rule of 15)**: If blood glucose drops below 70 mg/dL with shakiness or sweating, consume 15 grams of fast-acting carbohydrate (e.g., 4 oz fruit juice) and re-check in 15 minutes.\n• **Preventive Care**: Annual dilated eye exam, comprehensive foot exams, and microalbuminuria screening.`,
      wellnessTips: [
        'Prioritize high-fiber complex carbohydrates with low glycemic index.',
        'Inspect the soles of your feet daily for minor cuts or blisters.',
        'Maintain consistent spacing between meals to minimize glycemic spikes.',
      ],
      relatedDoctorQuestions: [
        'Doctor, what is my individualized HbA1c target, and what is my schedule for lipid and kidney lab monitoring?',
        'What symptoms of hypoglycemia should I watch for with my current medication regimen?',
      ],
    };
  }

  // 3. Heart Rhythm, Palpitations & Arrhythmia
  if (
    queryToMatch.includes('palpitation') ||
    queryToMatch.includes('irregular heart') ||
    queryToMatch.includes('heart flutter') ||
    queryToMatch.includes('coronary') ||
    queryToMatch.includes('दिल की धड़कन') ||
    queryToMatch.includes('बুকের ধড়ফড়')
  ) {
    const spoken = isHindi
      ? 'दिल की असामान्य धड़कन या घबराहट की स्थिति में कार्डियोलॉजिस्ट से ईसीजी की जांच करानी चाहिए। कैफीन और तनाव से बचें। डॉक्टर से पूछें कि क्या होल्टर मॉनिटरिंग की आवश्यकता है।'
      : isBengali
      ? 'বুকের ধড়ফড় বা অনিয়মিত হৃদস্পন্দনের ক্ষেত্রে কার্ডিওলজিস্টের কাছে ইসিজি পরীক্ষা করানো উচিত। অতিরিক্ত চা বা কফি এড়িয়ে চলুন এবং ডাক্তারকে জিজ্ঞাসা করুন রিদম মনিটরিং প্রয়োজন কিনা।'
      : 'Heart rhythm sensations such as fluttering or palpitations should be formally assessed by a Cardiologist with an electrocardiogram or Holter monitor. Avoid stimulants like excess caffeine, practice slow diaphragmatic breathing, and log when these episodes occur. A key consultation question is whether an echocardiogram or rhythm monitor is needed.';

    return {
      userInput: rawInput,
      detectedIntent: 'clinical_condition',
      spokenResponse: spoken,
      uiDisplayResponse: `💓 **Cardiovascular Rhythm & Palpitation Assessment**\n\n• **Diagnostic Workup**: Resting 12-lead ECG, 24-48 hour ambulatory Holter monitoring, or event recorder depending on symptom frequency.\n• **Common Triggers**: Caffeine, dehydration, acute emotional stress, sleep deprivation, or electrolyte fluctuations (potassium/magnesium).\n• **When to Seek Immediate Care**: Palpitations accompanied by chest pain, dizziness, near-fainting, or shortness of breath require emergency evaluation (112 / 911).`,
      wellnessTips: [
        'Reduce intake of high-caffeine beverages and energy drinks.',
        'Maintain adequate hydration with balanced electrolyte intake.',
        'Practice slow paced diaphragmatic breathing during mild flutter episodes.',
      ],
      relatedDoctorQuestions: [
        'Doctor, would a 24-hour Holter monitor or wearable ECG patch help capture my irregular heartbeat episodes?',
        'Could my palpitations be related to thyroid levels or electrolyte shifts?',
      ],
    };
  }

  // 4. Edema, Ankle Swelling & Fluid Retention
  if (
    queryToMatch.includes('edema') ||
    queryToMatch.includes('swollen ankle') ||
    queryToMatch.includes('swollen leg') ||
    queryToMatch.includes('swollen feet') ||
    queryToMatch.includes('ankle swelling') ||
    queryToMatch.includes('leg swelling') ||
    queryToMatch.includes('fluid retention') ||
    queryToMatch.includes('पैर में सूजन') ||
    queryToMatch.includes('পায়ে ফোলা')
  ) {
    const spoken = isHindi
      ? 'पैरों और टखनों में सूजन अक्सर रक्त संचार, शरीर में पानी रुकने, या एमलोडिपिन जैसी बीपी की दवाओं के कारण हो सकती है। आराम के लिए पैरों को कुछ देर ऊंचा रखें और नमक कम करें। डॉक्टर से पूछें कि क्या यह दवा का प्रभाव है।'
      : isBengali
      ? 'পা বা গোড়ালি ফোলা রক্তনালীর দুর্বলতা বা অ্যামলোডিপিনের মতো রক্তচাপের ওষুধের পার্শ্বপ্রতিক্রিয়া হতে পারে। পা কিছুটা উঁচুতে তুলে বিশ্রাম নিন এবং খাবারে লবণ কমান। ডাক্তারকে জিজ্ঞাসা করুন এটি কোনো ওষুধের পার্শ্বপ্রতিক্রিয়া কিনা।'
      : 'Bilateral lower leg and ankle swelling often stems from venous insufficiency, fluid retention, or specific medications like calcium channel blockers including Amlodipine. For daily comfort, elevate your legs above heart level for 20 minutes and avoid prolonged stationary sitting. It is important to ask your doctor whether your edema is a pharmaceutical side effect or related to heart or kidney function.';

    return {
      userInput: rawInput,
      detectedIntent: 'clinical_condition',
      spokenResponse: spoken,
      uiDisplayResponse: `🦶 **Clinical Condition Insight: Peripheral Edema & Ankle Swelling**\n\n• **Pharmacological Etiology**: Calcium channel blockers (such as Amlodipine) induce precapillary arteriolar vasodilation, resulting in dependent bilateral ankle edema in 5%–10% of patients.\n• **Differential Considerations**: Congestive heart failure, venous valvular insufficiency, chronic kidney disease, or deep vein thrombosis (unilateral sudden swelling).\n• **Supportive Measures**: Leg elevation above heart level for 20–30 minutes twice daily, avoiding prolonged stationary standing, and reducing dietary sodium.`,
      wellnessTips: [
        'Elevate feet on pillows when sitting or resting in bed.',
        'Take brief walking breaks every hour during prolonged desk work.',
        'Wear comfortable, non-constricting footwear.',
      ],
      relatedDoctorQuestions: [
        'Doctor, is my ankle swelling a known side effect of Amlodipine, or does it reflect heart or venous function?',
        'Should we consider adjusting the dosage or adding an alternative agent if the swelling persists?',
      ],
    };
  }

  // 5. Respiratory, Asthma & Chronic Cough
  if (
    queryToMatch.includes('asthma') ||
    queryToMatch.includes('chronic cough') ||
    queryToMatch.includes('wheez') ||
    queryToMatch.includes('shortness of breath') ||
    queryToMatch.includes('dyspnea') ||
    queryToMatch.includes('phlegm') ||
    queryToMatch.includes('दमा') ||
    queryToMatch.includes('হাঁপানি') ||
    queryToMatch.includes('কাশি')
  ) {
    const spoken = isHindi
      ? 'लगातार खांसी, घरघराहट या सांस लेने में परेशानी के लिए पल्मोनोलॉजिस्ट (श्वसन रोग विशेषज्ञ) से फेफड़ों की कार्यक्षमता (स्पायरोमेट्री) की जांच करानी चाहिए। भाप लेना और धूल-धुएं से बचना सहायक होता है।'
      : isBengali
      ? 'ক্রমাগত কাশি, হাঁপানি বা শ্বাসকষ্টের জন্য পালমোনোলজিস্ট বা বক্ষব্যাধি বিশেষজ্ঞের কাছে স্পাইরোমেট্রি পরীক্ষা করানো উচিত। গরম ভাপ নেওয়া এবং ধুলোবালি এড়িয়ে চলা উপকারী।'
      : 'Persistent cough, wheezing, and shortness of breath point toward airway inflammation or reactivity that should be evaluated by a Pulmonologist with spirometry. Supportive home steps include warm steam inhalation, sleeping with an elevated headrest, and avoiding dust or smoke triggers. Ask your clinician if a controller inhaler or allergy testing is recommended.';

    return {
      userInput: rawInput,
      detectedIntent: 'clinical_condition',
      spokenResponse: spoken,
      uiDisplayResponse: `🫁 **Clinical Condition Insight: Respiratory Health & Airway Reactivity**\n\n• **Evaluation**: Spirometry (FEV1/FVC ratio) pre- and post-bronchodilator to differentiate asthma from COPD.\n• **Medication Classes**: Inhaled Corticosteroids (ICS) for maintenance inflammation control; short-acting beta-agonists (SABA) for rescue relief.\n• **Environmental Triggers**: Smoke, airborne dust, cold dry air, strong chemical scents, or unmanaged gastroesophageal reflux.`,
      wellnessTips: [
        'Use warm steam inhalation for 10 minutes to loosen bronchial secretions.',
        'Sleep with head elevated by 30 degrees to reduce nocturnal cough.',
        'Avoid exposure to active or secondhand tobacco smoke.',
      ],
      relatedDoctorQuestions: [
        'Doctor, would spirometry or pulmonary function testing clarify the cause of my chronic respiratory symptoms?',
        'Do I need an updated asthma action plan with peak flow monitoring?',
      ],
    };
  }

  // 6. Cholesterol, Lipids & Dyslipidemia
  if (
    queryToMatch.includes('cholesterol') ||
    queryToMatch.includes('high cholesterol') ||
    queryToMatch.includes('ldl') ||
    queryToMatch.includes('hdl') ||
    queryToMatch.includes('triglyceride') ||
    queryToMatch.includes('lipid panel') ||
    queryToMatch.includes('dyslipidemia') ||
    queryToMatch.includes('कोलेस्ट्रॉल') ||
    queryToMatch.includes('কোলেস্টেরল')
  ) {
    const spoken = isHindi
      ? 'कोलेस्ट्रॉल में एलडीएल (खराब कोलेस्ट्रॉल) को कम करना दिल के दौरे के जोखिम को रोकने के लिए जरूरी है। एटोरवास्टेटिन जैसी दवाएं धमनियों में प्लाक को स्थिर करती हैं। आहार में घुलनशील फाइबर और ओट्स शामिल करें।'
      : isBengali
      ? 'কোলেস্টেরল নিয়ন্ত্রণে এলডিএল কমানো হৃদরোগের ঝুঁকি কমাতে অত্যন্ত জরুরি। স্ট্যাটিন জাতীয় ওষুধ ধমনীর সুরক্ষায় কাজ করে। খাবারে ফাইবার ও ওটস যুক্ত করুন এবং নিয়মিত লিপিড প্রোফাইল পরীক্ষা করান।'
      : 'Cholesterol management aims to lower LDL particles to prevent arterial plaque buildup and cardiovascular events. Statin therapy such as Atorvastatin is the evidence-based cornerstone for stabilizing arterial plaque. Beneficial dietary changes include substituting saturated animal fats with plant-based monounsaturated oils and soluble fiber from oats. A key question for your doctor is how your LDL target connects to your 10-year cardiovascular risk assessment.';

    return {
      userInput: rawInput,
      detectedIntent: 'clinical_condition',
      spokenResponse: spoken,
      uiDisplayResponse: `🧪 **Clinical Condition Insight: Cholesterol & Lipid Optimization**\n\n• **Lipid Profile Components**: Total Cholesterol, LDL (atherogenic primary target), HDL (reverse cholesterol transport), and Triglycerides.\n• **Atherosclerotic Risk Reduction**: Statin therapy (HMG-CoA reductase inhibitors) stabilizes coronary plaque and reduces cardiovascular morbidity.\n• **Dietary Adjustments**: Increase soluble fiber (oatmeal, legumes, psyllium); reduce saturated and trans-fat intake.`,
      wellnessTips: [
        'Incorporate 5-10 grams of soluble fiber daily (such as steel-cut oats or flaxseed).',
        'Replace saturated butter or ghee with heart-healthy monounsaturated olive or mustard oil.',
        'Undergo follow-up fasting lipid panels every 6 to 12 months as recommended.',
      ],
      relatedDoctorQuestions: [
        'Doctor, what is my target LDL number based on my 10-year ASCVD risk calculation?',
        'Do we need to monitor baseline liver enzymes (ALT/AST) alongside my statin therapy?',
      ],
    };
  }

  // 7. Digestive Health, Acid Reflux & GERD
  if (
    queryToMatch.includes('acid reflux') ||
    queryToMatch.includes('gerd') ||
    queryToMatch.includes('heartburn') ||
    queryToMatch.includes('gastritis') ||
    queryToMatch.includes('stomach burn') ||
    queryToMatch.includes('indigestion') ||
    queryToMatch.includes('bloating') ||
    queryToMatch.includes('एसिडिटी') ||
    queryToMatch.includes('বুক জ্বালা')
  ) {
    const spoken = isHindi
      ? 'एसिडिटी और सीने में जलन में खाने के तुरंत बाद लेटने से बचें, भोजन के 2-3 घंटे बाद ही सोएं और सिरहाना 6 इंच ऊंचा रखें। मिर्च-मसालेदार भोजन कम करें और डॉक्टर से पेट की जांच के बारे में सलाह लें।'
      : isBengali
      ? 'বুক জ্বালা বা অ্যাসিডিটির সমস্যায় খাওয়ার পর অন্তত ২-৩ ঘণ্টা শুয়ে পড়া এড়িয়ে চলুন। বালিশ কিছুটা উঁচু রাখুন এবং অতিরিক্ত মশলাযুক্ত খাবার পরিহার করুন।'
      : 'Acid reflux and heartburn occur when gastric acid irritates the esophageal lining. Practical comfort strategies include avoiding lying down for 2 to 3 hours after meals, elevating your head with extra pillows, and eating smaller, frequent meals while avoiding spicy or acidic triggers. A helpful question for your doctor is whether a short-term proton pump inhibitor or endoscopy is indicated.';

    return {
      userInput: rawInput,
      detectedIntent: 'clinical_condition',
      spokenResponse: spoken,
      uiDisplayResponse: `🍽️ **Clinical Condition Insight: Gastroesophageal Reflux (GERD) & Acid Care**\n\n• **Mechanism**: Incompetence or transient relaxation of the lower esophageal sphincter allowing acidic gastric contents into the esophagus.\n• **Lifestyle Pillars**: Avoid lying down within 3 hours of meals; elevate the head of bed by 6 inches; avoid late heavy dinners.\n• **Dietary Triggers**: Citrus fruits, tomatoes, caffeine, chocolate, peppermint, alcohol, and high-fat fried foods.`,
      wellnessTips: [
        'Remain upright for at least 2 to 3 hours after eating.',
        'Eat smaller, more frequent meals rather than large heavy dinners.',
        'Elevate the head of your bed by 6 inches using bed risers or a wedge pillow.',
      ],
      relatedDoctorQuestions: [
        'Doctor, are my symptoms typical GERD, or could they warrant an upper endoscopy or H. pylori screening?',
        'What is the recommended duration if we trial a proton pump inhibitor?',
      ],
    };
  }

  // 8. Fatigue, General Weakness & Anemia
  if (
    queryToMatch.includes('fatigue') ||
    queryToMatch.includes('tiredness') ||
    queryToMatch.includes('weakness') ||
    queryToMatch.includes('low energy') ||
    queryToMatch.includes('feeling weak') ||
    queryToMatch.includes('exhaustion') ||
    queryToMatch.includes('anemia') ||
    queryToMatch.includes('कमजोरी') ||
    queryToMatch.includes('थकान') ||
    queryToMatch.includes('দুর্বলতা')
  ) {
    const spoken = isHindi
      ? 'लगातार कमजोरी और थकान का कारण खून की कमी (एनीमिया), थायराइड असंतुलन या विटामिन की कमी हो सकता है। पर्याप्त नींद और पौष्टिक आहार लें। डॉक्टर से सीबीसी और थायराइड जांच की सलाह लें।'
      : isBengali
      ? 'ক্রমাগত ক্লান্তি ও দুর্বলতার পেছনে রক্তাল্পতা (অ্যানিমিয়া), থাইরয়েড বা ভিটামিনের ঘাটতি থাকতে পারে। সুষম খাবার খান এবং ডাক্তারবাবুর পরামর্শে সিবিসি ও থাইরয়েড পরীক্ষা করিয়ে নিন।'
      : 'Persistent fatigue and weakness can stem from nutritional deficits like iron deficiency anemia, thyroid imbalances, inadequate restorative sleep, or medication effects. Rest with scheduled hydration and balanced nutrition. Ask your doctor if basic laboratory tests, including a complete blood count, ferritin, vitamin B12, and thyroid panel, are warranted.';

    return {
      userInput: rawInput,
      detectedIntent: 'clinical_condition',
      spokenResponse: spoken,
      uiDisplayResponse: `⚡ **Clinical Condition Insight: Chronic Fatigue & Low Energy Triage**\n\n• **Primary Laboratory Screens**: Complete Blood Count (anemia), Serum Ferritin (iron stores), Thyroid-Stimulating Hormone (hypothyroidism), and Vitamin B12/D3.\n• **Sleep Architecture**: Evaluate for obstructive sleep apnea if fatigue is accompanied by loud snoring or morning headaches.\n• **Medication Reviews**: Beta-blockers, antihistamines, and certain sedatives can cause daytime drowsiness.`,
      wellnessTips: [
        'Maintain a consistent sleep window of 7-8 hours in a dark, cool room.',
        'Stay well hydrated with 2 liters of water daily.',
        'Take a 15-minute gentle outdoor walk in morning sunlight.',
      ],
      relatedDoctorQuestions: [
        'Doctor, could we run baseline screening labs (CBC, ferritin, TSH, B12) to investigate my persistent fatigue?',
        'Could any of my current prescription medications be contributing to daytime drowsiness?',
      ],
    };
  }

  // 9. Thyroid Disorders & Levothyroxine
  if (
    queryToMatch.includes('thyroid') ||
    queryToMatch.includes('hypothyroid') ||
    queryToMatch.includes('hyperthyroid') ||
    queryToMatch.includes('tsh') ||
    queryToMatch.includes('थायराइड') ||
    queryToMatch.includes('থাইরয়েড')
  ) {
    const spoken = isHindi
      ? 'थायराइड की समस्या में लेवोथायरोक्सिन दवा सुबह खाली पेट सादे पानी से ली जाती है, और इसके 45 मिनट बाद ही नाश्ता करना चाहिए। डॉक्टर से पूछें कि अगला टीएसएच टेस्ट कब कराना है।'
      : isBengali
      ? 'থাইরয়েডের সমস্যায় লেভোথাইরক্সিন ওষুধ সকালে খালি পেটে এক গ্লাস জল দিয়ে সেবন করা উচিত এবং তার অন্তত ৪৫ মিনিট পর প্রাতরাশ করা বাঞ্ছনীয়।'
      : 'Thyroid disorders alter overall metabolic regulation. If prescribed Levothyroxine for hypothyroidism, remember it must be taken first thing in the morning with plain water on an empty stomach, waiting 30 to 60 minutes before food or coffee. Ask your clinician when your TSH should be retested to ensure your dosage is well-balanced.';

    return {
      userInput: rawInput,
      detectedIntent: 'clinical_condition',
      spokenResponse: spoken,
      uiDisplayResponse: `🦋 **Clinical Condition Insight: Thyroid Regulation & Hormone Replacement**\n\n• **TSH Guideline**: Elevated TSH indicates hypothyroidism; suppressed TSH indicates hyperthyroidism.\n• **Administration Protocol**: Levothyroxine absorption is reduced by calcium, iron, coffee, and food; take immediately upon waking with water.\n• **Monitoring Timeline**: TSH levels take 6 to 8 weeks to reach steady state after any dosage change.`,
      wellnessTips: [
        'Take thyroid medication immediately upon waking with a full glass of water.',
        'Wait 45 to 60 minutes before having coffee, tea, breakfast, or calcium supplements.',
        'Keep a steady brand or formulation as prescribed by your endocrinologist.',
      ],
      relatedDoctorQuestions: [
        'Doctor, when should we recheck my TSH and free T4 levels to verify current dosing adequacy?',
        'Do any of my vitamins or supplements interfere with my thyroid hormone absorption?',
      ],
    };
  }

  // 10. Kidney & Renal Health
  if (
    queryToMatch.includes('kidney') ||
    queryToMatch.includes('renal') ||
    queryToMatch.includes('creatinine') ||
    queryToMatch.includes('egfr') ||
    queryToMatch.includes('nephrology') ||
    queryToMatch.includes('गुर्दे') ||
    queryToMatch.includes('किडनी') ||
    queryToMatch.includes('বৃক্ক')
  ) {
    const spoken = isHindi
      ? 'किडनी के स्वास्थ्य की जांच सीरम क्रिएटिनिन और eGFR टेस्ट से होती है। पर्याप्त पानी पिएं, बीपी नियंत्रित रखें, और बिना डॉक्टर की सलाह के दर्द निवारक (आईबुप्रोफेन आदि) न लें।'
      : isBengali
      ? 'কিডনির সুস্থতা নির্ণয়ে ক্রিয়েটিনিন ও eGFR টেস্ট গুরুত্বপূর্ণ। রক্তচাপ নিয়ন্ত্রণে রাখুন, পরিমিত জল পান করুন এবং চিকিৎসকের পরামর্শ ছাড়া ব্যথানাশক ওষুধ সেবন করবেন না।'
      : 'Kidney function is assessed by serum creatinine, blood urea nitrogen, and estimated filtration rate (eGFR). Protecting renal health requires strict blood pressure control, proper hydration, and strictly avoiding over-the-counter NSAID painkillers like Ibuprofen if renal function is reduced. A key question for your doctor is whether any current medications need dose adjustment for your kidney status.';

    return {
      userInput: rawInput,
      detectedIntent: 'clinical_condition',
      spokenResponse: spoken,
      uiDisplayResponse: `🫘 **Clinical Condition Insight: Renal Function & Nephrology Triage**\n\n• **Biomarkers**: Serum Creatinine, Blood Urea Nitrogen (BUN), eGFR, and Urine Albumin-to-Creatinine Ratio (uACR).\n• **Nephrotoxic Cautions**: Over-the-counter NSAIDs (Ibuprofen, Naproxen) cause renal vasoconstriction; always check with a clinician before taking.\n• **Renal Protection**: Tight blood pressure (< 130/80) and blood sugar control are the primary defenses against progressive kidney disease.`,
      wellnessTips: [
        'Maintain balanced daily hydration with water (unless on strict fluid restriction).',
        'Avoid self-medicating with non-steroidal anti-inflammatory pain medications (NSAIDs).',
        'Keep home blood pressure rigorously in target range.',
      ],
      relatedDoctorQuestions: [
        'Doctor, what is my latest eGFR and stage of renal function?',
        'Do any of my prescribed medications require kidney-adjusted dosing?',
      ],
    };
  }

  // 11. Fever, Infections & Antibiotics
  if (
    queryToMatch.includes('fever') ||
    queryToMatch.includes('high temperature') ||
    queryToMatch.includes('chills') ||
    queryToMatch.includes('infection') ||
    queryToMatch.includes('antibiotic') ||
    queryToMatch.includes('बुखार') ||
    queryToMatch.includes('জ্বর')
  ) {
    const spoken = isHindi
      ? 'बुखार संक्रमण से लड़ने की शरीर की प्राकृतिक प्रक्रिया है। आराम करें, पर्याप्त तरल पदार्थ पिएं, और तापमान नोट करें। यदि डॉक्टर ने एंटीबायोटिक दी है, तो उसका पूरा कोर्स अवश्य समाप्त करें।'
      : isBengali
      ? 'জ্বর হলো সংক্রমণের বিরুদ্ধে শরীরের স্বাভাবিক প্রতিক্রিয়া। পর্যাপ্ত বিশ্রাম ও তরল খাবার গ্রহণ করুন। ডাক্তারবাবু অ্যান্টিবায়োটিক প্রেসক্রাইব করলে তার সম্পূর্ণ কোর্স শেষ করা আবশ্যক।'
      : 'Fever is the immune system\'s response to infection. Rest, monitor your temperature every 4 to 6 hours, and stay well hydrated with oral electrolyte fluids. If your doctor prescribes an antibiotic, make sure to complete the entire course as written, even after you feel completely recovered, to avoid antibiotic resistance.';

    return {
      userInput: rawInput,
      detectedIntent: 'clinical_condition',
      spokenResponse: spoken,
      uiDisplayResponse: `🌡️ **Clinical Condition Insight: Fever & Infection Care**\n\n• **Temperature Monitoring**: Document oral or tympanic readings every 4 to 6 hours alongside associated symptoms.\n• **Antibiotic Stewardship**: Antibiotics treat bacterial infections only, not viral colds; complete all doses to avoid antimicrobial resistance.\n• **Urgent Thresholds**: Persistent fever > 102°F (38.9°C) for > 3 days, stiff neck, shortness of breath, or confusion requires immediate evaluation.`,
      wellnessTips: [
        'Drink plenty of oral rehydration fluids, soups, and warm water.',
        'Rest in a cool, well-ventilated room with light breathable clothing.',
        'Use cool moist washcloths on the forehead for comfort.',
      ],
      relatedDoctorQuestions: [
        'Doctor, do my symptoms indicate a viral or bacterial source?',
        'What specific warning symptoms should prompt me to seek urgent re-evaluation?',
      ],
    };
  }

  // 12. Consultation Notes & Note A vs Note B Comparison Synthesis
  if (
    queryToMatch.includes('compare note') ||
    queryToMatch.includes('what are the notes') ||
    queryToMatch.includes('difference between note a and note b') ||
    queryToMatch.includes('what is in note a') ||
    queryToMatch.includes('what is in note b') ||
    queryToMatch.includes('explain the notes') ||
    queryToMatch.includes('summary of notes') ||
    queryToMatch.includes('what changed between visits')
  ) {
    const spoken = isHindi
      ? 'इस सत्र में, डॉ. सारा चेन का नोट ए एंजाइना और उच्च रक्तचाप के लिए मेटोप्रोलोल 25 मिलीग्राम शुरू करने का दस्तावेज़ देता है। दो महीने बाद डॉ. रॉबर्ट वेंस का नोट बी टखने की सूजन को देखते हुए एमलोडिपिन 5 मिलीग्राम में बदलाव का प्रस्ताव करता है।'
      : isBengali
      ? 'এই সেশনে, ড. সারা চেনের নোট এ-তে রক্তচাপ ও অ্যানজাইনার জন্য মেটোপ্রোলল শুরুর কথা রয়েছে। দুই মাস পর ড. রবার্ট ভ্যান্সের নোট বি-তে গোড়ালি ফোলা লক্ষ্য করে অ্যামলোডিপিন ৫ মিগ্রা চালুর প্রস্তাব করা হয়েছে।'
      : 'In this session, Note A from Dr. Sarah Chen documents starting Metoprolol 25 milligrams for exertional angina and hypertension. Note B from Dr. Robert Vance two months later observes improved blood pressure alongside bilateral ankle edema, proposing a transition from Metoprolol to Amlodipine 5 milligrams. OpinionBridge links these exact differences to original quotes so you can discuss the transition plan with your physician.';

    return {
      userInput: rawInput,
      detectedIntent: 'note_comparison_summary',
      spokenResponse: spoken,
      uiDisplayResponse: `📑 **OpinionBridge Consultation Notes Summary**\n\n• **Note A (Dr. Sarah Chen, Baseline)**: Diagnosed mild exertional angina and Stage 1 hypertension; initiated Metoprolol Tartrate 25mg BID.\n• **Note B (Dr. Robert Vance, Follow-Up)**: Documented blood pressure reduction (128/82 mmHg) with new mild bilateral ankle edema; recommended tapering Metoprolol and initiating Amlodipine 5mg daily.\n• **Verified Differences**: OpinionBridge links all documented changes to verbatim excerpts so you can discuss the medication transition with your doctor.`,
      relatedDoctorQuestions: [
        'Doctor, could you clarify whether my bilateral ankle edema is related to the medication transition from Metoprolol to Amlodipine?',
      ],
    };
  }

  // =========================================================================
  // 5. REASONING LAYER: Navigation & System Autopilot
  // =========================================================================
  if (
    normalized.includes('walkthrough') ||
    normalized.includes('judge demo') ||
    normalized.includes('show me demo') ||
    normalized.includes('instant demo') ||
    normalized.includes('start demo')
  ) {
    const spoken = isHindi
      ? 'मैं आपके लिए 1-क्लिक जज वॉकथ्रू शुरू कर रहा हूँ।'
      : isBengali
      ? 'আমি আপনার জন্য তাত্ক্ষণিক ডেমো ওয়াকথ্রু শুরু করছি।'
      : 'Launching the 1-Click Judge Walkthrough. I will guide you through evidence extraction, quotation review, and comparison.';

    return {
      userInput: rawInput,
      detectedIntent: 'navigation',
      spokenResponse: spoken,
      uiDisplayResponse: '⚡ **Autopilot Activated**: Launching 1-Click Judge Walkthrough with synthetic cardiology evidence.',
      triggeredAction: 'walkthrough',
      actionLabel: '1-Click Walkthrough',
    };
  }

  if (
    normalized.includes('load note') ||
    normalized.includes('load demo') ||
    normalized.includes('synthetic note') ||
    normalized.includes('example note')
  ) {
    const spoken = isHindi
      ? 'कार्डियोलॉजी के सिंथेटिक क्लिनिकल नोट्स लोड किए जा रहे हैं।'
      : isBengali
      ? 'কার্ডিওলজির ক্লিনিকাল নোট লোড করা হচ্ছে।'
      : 'Loading synthetic Cardiology consultation notes into local memory.';

    return {
      userInput: rawInput,
      detectedIntent: 'navigation',
      spokenResponse: spoken,
      uiDisplayResponse: '📝 **Notes Loaded**: Populated Note A (Dr. Sarah Chen) and Note B (Dr. Robert Vance).',
      triggeredAction: 'load_synthetic',
      actionLabel: 'Load Notes',
    };
  }

  if (normalized.includes('emergency') || normalized.includes('triage') || normalized.includes('ambulance') || normalized.includes('112')) {
    const spoken = isHindi
      ? 'इमरजेंसी ट्रायज मॉड्यूल खोला जा रहा है।'
      : isBengali
      ? 'জরুরি ট্রায়াজ মডিউল খোলা হচ্ছে।'
      : 'Navigating to the Emergency Triage and Deterministic Red-Flag module.';

    return {
      userInput: rawInput,
      detectedIntent: 'navigation',
      spokenResponse: spoken,
      uiDisplayResponse: '🚨 **Navigating**: Emergency Red-Flag Triage & HL7 FHIR Exporter.',
      triggeredAction: 'navigate_emergency',
      actionLabel: 'Open Emergency Triage',
    };
  }

  if (normalized.includes('rural') || normalized.includes('clinic') || normalized.includes('doctor near') || normalized.includes('hospital near')) {
    const spoken = isHindi
      ? 'ग्रामीण डायग्नोस्टिक्स और क्लिनिक खोज मॉड्यूल खोला जा रहा है।'
      : isBengali
      ? 'গ্রামীণ ক্লিনিক অনুসন্ধান মডিউল খোলা হচ্ছে।'
      : 'Opening Rural Diagnostics and low-bandwidth healthcare provider directory.';

    return {
      userInput: rawInput,
      detectedIntent: 'navigation',
      spokenResponse: spoken,
      uiDisplayResponse: '🏥 **Navigating**: Rural Diagnostics & Care Coordination Module.',
      triggeredAction: 'navigate_rural',
      actionLabel: 'Open Rural Directory',
    };
  }

  if (normalized.includes('reset') || normalized.includes('clear') || normalized.includes('start over')) {
    const spoken = isHindi
      ? 'सभी डेटा रीसेट किया गया।'
      : isBengali
      ? 'সমস্ত তথ্য মুছে ফেলা হয়েছে।'
      : 'Clearing all consultation data from memory and resetting your workspace.';

    return {
      userInput: rawInput,
      detectedIntent: 'navigation',
      spokenResponse: spoken,
      uiDisplayResponse: '🔄 **Workspace Cleared**: Volatile memory sanitized.',
      triggeredAction: 'clear_data',
      actionLabel: 'Reset Workspace',
    };
  }

  // =========================================================================
  // 6. REASONING LAYER: Medical Jargon Buster (Search Glossary)
  // =========================================================================
  for (const term of MEDICAL_GLOSSARY) {
    if (
      normalized.includes(term.term.toLowerCase()) ||
      term.aliases?.some((a) => normalized.includes(a.toLowerCase()))
    ) {
      const spoken = isHindi
        ? `${term.term} का सरल अर्थ है: ${term.simpleDefinition} अपने डॉक्टर से पूछें: ${term.doctorTip}`
        : isBengali
        ? `${term.term} এর অর্থ হলো: ${term.simpleDefinition} ডাক্তারকে জিজ্ঞাসা করুন: ${term.doctorTip}`
        : `${term.term} means ${term.simpleDefinition} A helpful question to ask your physician is: "${term.doctorTip}"`;

      return {
        userInput: rawInput,
        detectedIntent: 'medical_jargon',
        spokenResponse: spoken,
        uiDisplayResponse: `📖 **Clinical Concept Explained: ${term.term}**\n\n• **Category**: ${term.category}\n• **Plain-Language Meaning**: ${term.simpleDefinition}\n\n**Recommended Discussion Question:**\n*"${term.doctorTip}"*`,
        relatedDoctorQuestions: [term.doctorTip],
      };
    }
  }

  // =========================================================================
  // 7. REASONING LAYER: Second-Opinion Strategy & Decision Support
  // =========================================================================
  if (
    normalized.includes('second opinion') ||
    normalized.includes('who is right') ||
    normalized.includes('disagree') ||
    normalized.includes('difference between') ||
    normalized.includes('which doctor') ||
    normalized.includes('conflict')
  ) {
    const spoken = isHindi
      ? 'जब दो डॉक्टर अलग सलाह देते हैं, तो इसका मतलब गलती होना नहीं है। अक्सर नए टेस्ट या समय के साथ स्थिति बदलने से ऐसा होता है। ओपिनियनब्रिज दोनों डॉक्टरों के सटीक उद्धरण दिखाकर आपको सही सवाल तैयार करने में मदद करता है।'
      : isBengali
      ? 'দুজন ডাক্তারের ভিন্ন মতামতের অর্থ ভুল নয়, বরং সময়ের সাথে নতুন পরীক্ষা বা ভিন্ন দৃষ্টিকোণ হতে পারে। ওপিনিয়নব্রিজ আপনাকে উপযুক্ত প্রশ্ন তৈরি করতে সহায়তা করে।'
      : 'In medical second opinions, differing notes usually reflect updated diagnostics or a subspecialty perspective rather than an error. OpinionBridge highlights exact quotations from both notes so you can ask neutral, evidence-grounded questions at your next appointment.';

    return {
      userInput: rawInput,
      detectedIntent: 'second_opinion_strategy',
      spokenResponse: spoken,
      uiDisplayResponse: `⚖️ **Second-Opinion Clinical Strategy**\n\n• **Time-Lapse Factor**: Consultation B often benefits from intervening lab results or therapeutic trials.\n• **Subspecialty Focus**: Electrophysiologists, interventionalists, and general cardiologists emphasize differing aspects.\n• **Constructive Approach**: Rather than choosing a "winner", bring the Discussion Sheet to your next visit to clarify why Doctor B modified Doctor A's initial plan.`,
      relatedDoctorQuestions: [
        'Doctor, how did my recent test results influence your modified treatment plan compared to my previous consultation?',
      ],
    };
  }

  // =========================================================================
  // 8. REASONING LAYER: Human-Like Conversational Greeting, Wake-Words & Audio Check-Ins
  // =========================================================================
  const cleanWakeWord = queryToMatch.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'’]/g, ' ').trim();
  const isGreetingWord =
    cleanWakeWord === '' ||
    cleanWakeWord === 'jarvis' ||
    cleanWakeWord === 'hey jarvis' ||
    cleanWakeWord === 'hi jarvis' ||
    cleanWakeWord === 'hello jarvis' ||
    cleanWakeWord === 'hello' ||
    cleanWakeWord === 'hi' ||
    cleanWakeWord === 'hey' ||
    cleanWakeWord === 'greetings' ||
    cleanWakeWord === 'good morning' ||
    cleanWakeWord === 'good afternoon' ||
    cleanWakeWord === 'good evening' ||
    cleanWakeWord.includes('wake up') ||
    cleanWakeWord === 'are you there' ||
    cleanWakeWord.includes('namaste') ||
    cleanWakeWord.includes('नमस्ते') ||
    cleanWakeWord.includes('নমস্কার') ||
    cleanWakeWord.includes('হ্যালো জার্ভিস') ||
    cleanWakeWord.includes('kemon acho');

  const isGreeting = isGreetingWord && cleanWakeWord.split(/\s+/).length <= 4;

  const isAudioCheck =
    queryToMatch.includes('can you hear me') ||
    queryToMatch.includes('hear me') ||
    queryToMatch.includes('are you listening') ||
    queryToMatch.includes('सुन पा रहे') ||
    queryToMatch.includes('सुन रहे') ||
    queryToMatch.includes('শুনতে পাচ্ছ') ||
    queryToMatch.includes('শুনতে পাচ্ছেন');

  const isIdentityInquiry =
    queryToMatch.includes('who are you') ||
    queryToMatch.includes('what can you do') ||
    queryToMatch.includes('तुम कौन हो') ||
    queryToMatch.includes('তুমি কে');

  const isThanking =
    queryToMatch.includes('thank you') ||
    queryToMatch.includes('thanks') ||
    queryToMatch.includes('धन्यवाद') ||
    queryToMatch.includes('ধন্যবাদ');

  if (isAudioCheck) {
    const spoken = isHindi
      ? 'हाँ, मैं आपको बिल्कुल साफ सुन रहा हूँ! मैं आपकी स्वास्थ्य और दवाओं से जुड़ी सहायता के लिए तैयार हूँ।'
      : isBengali
      ? 'হ্যাঁ, আমি আপনাকে স্পষ্ট শুনতে পাচ্ছি! আপনার স্বাস্থ্য ও চিকিৎসার যেকোনো বিষয়ে সাহায্য করতে আমি প্রস্তুত।'
      : 'Yes, I hear you loud and clear! I am ready to assist with your medical questions, medication facts, or department triage.';

    return {
      userInput: rawInput,
      detectedIntent: 'general_conversation',
      spokenResponse: spoken,
      uiDisplayResponse: `🎙️ **Voice Link Active**\n\nAudio stream connected. Jarvis is listening. You can speak naturally in English, Hindi, or Bengali.`,
    };
  }

  if (isGreeting) {
    const spoken = isPatientGuide
      ? isHindi
        ? 'नमस्ते! मैं जार्विस हूँ, आपका क्लिनिकल नोट गाइड। मैं आपके नोट्स में उद्धरण खोजने, चिकित्सा शब्दों को समझाने और आपके डॉक्टर के लिए सवाल तैयार करने में मदद कर सकता हूँ।'
        : isBengali
        ? 'নমস্কার! আমি জার্ভিস, আপনার ক্লিনিকাল নোট গাইড। আমি প্রেসক্রিপশন নোটের তথ্য পর্যালোচনা ও ডাক্তারের জন্য নিরপেক্ষ প্রশ্ন তৈরিতে সাহায্য করতে পারি।'
        : 'Hello! I am Jarvis, your clinical guide. I can help locate exact quotations in your consultation notes, explain clinical terms from the glossary, and draft neutral questions for your doctor.'
      : isHindi
      ? 'नमस्ते! मैं जार्विस हूँ। आप मुझसे दवाओं, दर्द के प्रबंधन, या किस डॉक्टर को दिखाना चाहिए, इस बारे में पूछ सकते हैं।'
      : isBengali
      ? 'নমস্কার! আমি জার্ভিস। আপনি যেকোনো ওষুধ, শারীরিক সমস্যা বা কোন বিশেষজ্ঞ ডাক্তার দেখানো প্রয়োজন, সে বিষয়ে জিজ্ঞাসা করতে পারেন।'
      : "Hello! I'm Jarvis, your healthcare companion. How can I help you today? You can ask about allopathic medications, everyday home wellness, or which medical specialist to consult.";

    return {
      userInput: rawInput,
      detectedIntent: 'general_conversation',
      spokenResponse: spoken,
      uiDisplayResponse: isPatientGuide
        ? `👋 **Jarvis • Clinical Note Guide Online**\n\nI can assist you with:\n• 🔍 Finding exact quotations across Note A and Note B\n• 📖 Explaining medical terms from the clinical glossary\n• ❓ Drafting neutral questions for your next appointment\n• ⚡ Starting a precomputed synthetic walkthrough`
        : `👋 **Hello! Jarvis Autonomous Copilot Online**\n\nSpeak or type any question:\n• *"Which doctor should I see for knee pain?"*\n• *"Explain Lisinopril and blood pressure."*\n• *"Warm water and hydration advice."*\n• *"Start 1-click walkthrough."*`,
    };
  }

  if (isIdentityInquiry) {
    const spoken = isPatientGuide
      ? 'I am Jarvis, serving as your clinical note and evidence preparation guide. I help you find exact quotations in your notes, understand clinical terms, and draft neutral questions for your doctor.'
      : isHindi
      ? 'मैं जार्विस हूँ, ओपिनियनब्रिज का क्लिनिकल कोपायलट। मैं दो डॉक्टरों की पर्चियों की तुलना, दवाओं के असर और सही डॉक्टर के विभाग की जानकारी देता हूँ।'
      : isBengali
      ? 'আমি জার্ভিস, ওপিনিয়নব্রিজের ক্লিনিকাল সহকারী। আমি প্রেসক্রিপশনের তথ্য তুলনা, ওষুধের কার্যকারিতা এবং সঠিক ডাক্তার নির্বাচনে সহায়তা করি।'
      : 'I am Jarvis, your clinical and wellness copilot. I compare consultation notes, clarify allopathic medications, provide supportive wellness care, and guide you to the right medical department.';

    return {
      userInput: rawInput,
      detectedIntent: 'general_conversation',
      spokenResponse: spoken,
      uiDisplayResponse: isPatientGuide
        ? `📋 **About Jarvis (Clinical Guide Mode)**\n\n• **Source-Linked Evidence**: Locates exact quotations in your consultation notes without hallucination.\n• **Jargon Buster**: Plain-language definitions for clinical terms and medication classes.\n• **Neutral Questions**: Prepares constructive questions for your doctor without challenging clinical authority.\n• **Strict Non-Diagnostic Scope**: Never diagnoses, ranks doctors, or changes treatment.`
        : `🤖 **About Jarvis Autonomous Copilot**\n\n• **Clinical Department Triage**: Matches symptoms to medical specialties (Cardiology, Neurology, Orthopedics, etc.).\n• **Pharmacology Knowledge**: Class, mechanism of action, monitoring labs, and drug interactions.\n• **Everyday Home Wellness**: Hydration, posture, steam, and comfort care.\n• **Second-Opinion Evidence**: Compares consultations note-by-note without diagnostic bias.`,
    };
  }

  if (isThanking) {
    const spoken = isHindi
      ? 'आपका स्वागत है! आपके स्वास्थ्य का ध्यान रखना मेरी प्राथमिकता है।'
      : isBengali
      ? 'আপনাকে স্বাগতম! আপনার সুস্বাস্থ্য কামনা করি।'
      : 'You are very welcome! I am always here to support your clinical journey and clarify your health questions.';

    return {
      userInput: rawInput,
      detectedIntent: 'general_conversation',
      spokenResponse: spoken,
      uiDisplayResponse: `🙏 **Always Here to Help**\n\nFeel free to ask more questions anytime.`,
    };
  }

  // =========================================================================
  // 9. DEFAULT EXPERT CLINICAL RESPONSE (Dynamic, Zero Robotic Intros)
  // =========================================================================
  const topicWords = queryToMatch
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'’]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 3 &&
        ![
          'what',
          'when',
          'where',
          'which',
          'about',
          'tell',
          'help',
          'know',
          'with',
          'this',
          'that',
          'from',
          'have',
          'feel',
          'some',
          'please',
        ].includes(w)
    );

  const topicFocus =
    topicWords.length > 0
      ? `regarding "${topicWords.slice(0, 3).join(' ')}"`
      : 'for your health inquiry';

  const defaultSpoken = isHindi
    ? `आपकी चिकित्सा संबंधी पूछताछ के लिए, मैं दवाओं के प्रभाव, विशेषज्ञ डॉक्टरों के विभाग, और डॉक्टर से परामर्श के लिए प्रश्नों में सहायता कर सकता हूँ।`
    : isBengali
    ? `আপনার চিকিৎসা সংক্রান্ত তথ্যের জন্য, मैं दवाओं के प्रभाव, विशेषज्ञ डॉक्टरों के विभाग, और डॉक्टर से परामर्श के लिए प्रश्नों में सहायता कर सकता हूँ।`
    : `For your clinical inquiry ${topicFocus}, I can explain related medications, evaluate symptom departments for specialist referral, or prepare neutral questions for your next doctor appointment.`;

  return {
    userInput: rawInput,
    detectedIntent: 'general_conversation',
    spokenResponse: defaultSpoken,
    uiDisplayResponse: `💬 **Clinical Guidance & Consultation Preparation**\n\n• **🏥 Specialist Departments**: Triage for Cardiology, Pulmonology, Neurology, Orthopedics, Gastroenterology, Dermatology, etc.\n• **💊 Allopathic Medications**: Mechanisms, drug transitions, and laboratory monitoring.\n• **🧘 Supportive Care**: Biomechanical posture, hydration, and non-pharmacological comfort.\n• **❓ Neutral Doctor Questions**: Grounded questions for your prescribing clinician.`,
  };
}
