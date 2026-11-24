/**
 * Deterministic Red-Flag Safety Engine
 * 
 * Peer-Reviewed Clinical Standard:
 * Pure deterministic rule engine evaluating acute, time-sensitive emergency criteria
 * BEFORE any LLM inference is initiated. Ensures life-threatening conditions (e.g. STEMI,
 * stroke, respiratory arrest, anaphylaxis, pediatric danger signs) bypass AI latency
 * and immediately trigger local emergency escalation (112/911/ER).
 * 
 * References:
 * - Emergency Severity Index (ESI) Implementation Handbook v4
 * - WHO Integrated Management of Childhood Illness (IMCI) Danger Signs
 * - American Heart Association (AHA) / American Stroke Association (ASA) FAST criteria
 */

export interface RedFlagRule {
  id: string;
  category: 'ischemic_cardiac' | 'stroke_fast' | 'severe_hypoxia_respiratory' | 'hemodynamic_shock' | 'pediatric_danger_sign' | 'anaphylaxis';
  label: string;
  severity: 'immediate_life_threat' | 'high_urgency_escalation';
  rationale: string;
  recommendedAction: string;
  firstAidProtocols: string[];
  keywords: RegExp[];
  vitalSignsPredicate?: (vitals: {
    hr?: number;
    bpSystolic?: number;
    bpDiastolic?: number;
    rr?: number;
    spO2?: number;
    tempF?: number;
  }) => boolean;
}

export interface RedFlagEvaluationResult {
  isRedFlag: boolean;
  matchedRules: {
    id: string;
    category: string;
    label: string;
    severity: string;
    rationale: string;
    recommendedAction: string;
    firstAidProtocols: string[];
  }[];
  primaryRecommendation: string;
  bypassedAILatencyMs: number;
}

export const DETERMINISTIC_RED_FLAG_RULES: RedFlagRule[] = [
  {
    id: 'RF-CARD-001',
    category: 'ischemic_cardiac',
    label: 'Suspected Acute Coronary Syndrome / STEMI',
    severity: 'immediate_life_threat',
    rationale: 'Severe retrosternal chest pressure or crushing sensation radiating to arm, neck, or jaw is a hallmark of acute myocardial ischemia.',
    recommendedAction: 'Immediate 112/911 emergency dispatch. Keep patient sitting upright and initiate cardiac monitor / EMS protocol.',
    firstAidProtocols: [
      'Have patient sit and rest in a comfortable position (e.g. leaning against a sturdy wall or chair).',
      'Call emergency services (112 or 911) immediately for ambulance transport.',
      'Loosen tight neckwear, collars, belts, or restrictive clothing around the chest.',
      'Keep patient calm; avoid any walking, stair climbing, or physical exertion.',
    ],
    keywords: [
      /\b(?:crushing|heavy|squeezing|severe)\s+(?:chest\s+)?pressure\b/i,
      /\bchest\s+pain\s+(?:radiat|spread)(?:ing)?\s+to\s+(?:left\s+arm|jaw|neck|back)\b/i,
      /\b(?:retrosternal|substernal)\s+(?:chest\s+)?(?:pain|tightness|pressure)\b/i,
      /\b(?:heart\s+attack|myocardial\s+infarction|stemi)\b/i,
    ],
  },
  {
    id: 'RF-STROKE-001',
    category: 'stroke_fast',
    label: 'Suspected Acute Stroke (FAST Positive)',
    severity: 'immediate_life_threat',
    rationale: 'Sudden onset unilateral facial droop, arm drift, or speech disturbance requires urgent emergent neurovascular assessment within the thrombolysis window.',
    recommendedAction: 'Immediate code stroke escalation. Note exact time of onset and arrange immediate transport to stroke-capable center.',
    firstAidProtocols: [
      'Call emergency services (112 / 911) immediately and explicitly state "Suspected Acute Stroke".',
      'Note and write down the exact time symptoms were first noticed by family or patient.',
      'Keep patient resting flat, or slightly elevate head (15–30°) if patient feels nauseated.',
      'DO NOT give any food, liquids, or oral medications (including aspirin) due to choking risk.',
    ],
    keywords: [
      /\b(?:facial\s+droop|face\s+numb(?:ness)?|asymmetric(?:al)?\s+smile)\b/i,
      /\b(?:slurred\s+speech|unable\s+to\s+speak|aphasia|garbled\s+words)\b/i,
      /\b(?:one-sided|unilateral)\s+(?:arm|leg|body)\s+(?:weakness|paralysis|numbness)\b/i,
      /\b(?:sudden\s+loss\s+of\s+vision|acute\s+diplopia)\b/i,
      /\b(?:acute|sudden)\s+(?:ataxia|loss\s+of\s+balance|unable\s+to\s+stand)\b/i,
    ],
  },
  {
    id: 'RF-RESP-001',
    category: 'severe_hypoxia_respiratory',
    label: 'Acute Respiratory Failure / Critical Hypoxia',
    severity: 'immediate_life_threat',
    rationale: 'Oxygen saturation below 90% or severe respiratory distress indicates impending hypoxic respiratory arrest.',
    recommendedAction: 'Immediate high-flow oxygen, airway positioning, and urgent emergency response.',
    firstAidProtocols: [
      'Position patient sitting upright in High Fowler\'s position (upright in a chair) to ease breathing.',
      'Loosen restrictive clothing around neck and chest to maximize thoracic expansion.',
      'Ensure fresh air circulation (open windows) and call 112 / 911 immediately for emergency oxygen.',
      'Continuously monitor breathing; keep patient calm and do not leave them unattended.',
    ],
    keywords: [
      /\b(?:gasping\s+for\s+air|cannot\s+breathe|unable\s+to\s+breathe|choking)\b/i,
      /\b(?:cyanosis|blue\s+lips|blue\s+fingers)\b/i,
      /\b(?:stridor|inspiratory\s+crowing)\b/i,
      /\b(?:severe\s+respiratory\s+distress|air\s+hunger)\b/i,
    ],
    vitalSignsPredicate: (v) => (v.spO2 !== undefined && v.spO2 < 90) || (v.rr !== undefined && (v.rr < 8 || v.rr > 32)),
  },
  {
    id: 'RF-SHOCK-001',
    category: 'hemodynamic_shock',
    label: 'Hemodynamic Instability / Circulatory Shock',
    severity: 'immediate_life_threat',
    rationale: 'Profound hypotension accompanied by altered mental status, diaphoresis, or severe bleeding signifies inadequate tissue perfusion.',
    recommendedAction: 'Place patient in supine position with legs elevated if conscious, control hemorrhage, and escalate to ER immediately.',
    firstAidProtocols: [
      'Call emergency services (112 / 911) immediately for critical shock resuscitation.',
      'Place patient lying flat on their back and elevate legs ~12 inches if no spine or head trauma.',
      'Cover patient with a clean blanket to maintain body warmth and prevent hypothermia.',
      'If active external bleeding is visible, apply firm, continuous direct pressure with clean cloth.',
    ],
    keywords: [
      /\b(?:profuse|severe|uncontrolled)\s+bleeding\b/i,
      /\b(?:arterial\s+spurting|massive\s+hemorrhage)\b/i,
      /\b(?:unresponsive|unconscious|passed\s+out|collapsed)\b/i,
      /\b(?:cold\s+and\s+clammy|ashen|pale\s+and\s+sweaty)\b/i,
    ],
    vitalSignsPredicate: (v) => (v.bpSystolic !== undefined && v.bpSystolic < 80),
  },
  {
    id: 'RF-PED-001',
    category: 'pediatric_danger_sign',
    label: 'WHO IMCI Pediatric General Danger Sign',
    severity: 'immediate_life_threat',
    rationale: 'In children, inability to feed, persistent vomiting, convulsions, or extreme lethargy indicate critical illness requiring instant medical intervention.',
    recommendedAction: 'Immediate pediatric emergency referral. Keep child warm and maintain clear airway.',
    firstAidProtocols: [
      'Seek immediate emergency transport to the nearest pediatric-capable hospital.',
      'Keep the child warm via skin-to-skin contact or wrap in dry, warm blankets.',
      'Maintain an open airway; if child is vomiting, turn gently onto their side (recovery position).',
      'Do not force food, oral fluids, or medications if the child is lethargic or convulsing.',
    ],
    keywords: [
      /\b(?:unable\s+to\s+drink|cannot\s+breastfeed|unable\s+to\s+suck)\b/i,
      /\b(?:vomits\s+everything|persistent\s+projectile\s+vomiting)\b/i,
      /\b(?:convulsing|seizure|fits)\s+(?:in\s+child|in\s+infant|in\s+baby)?\b/i,
      /\b(?:child\s+unusually\s+sleepy|unresponsive\s+infant|floppy\s+baby)\b/i,
    ],
  },
  {
    id: 'RF-ANAPH-001',
    category: 'anaphylaxis',
    label: 'Suspected Acute Anaphylaxis',
    severity: 'immediate_life_threat',
    rationale: 'Rapidly progressive airway edema, tongue swelling, or hives with dyspnea represents life-threatening systemic hypersensitivity.',
    recommendedAction: 'Immediate Intramuscular Epinephrine auto-injector if available; contact emergency response immediately.',
    firstAidProtocols: [
      'Call emergency services (112 / 911) immediately and announce acute anaphylactic shock.',
      'If the patient carries a prescribed epinephrine auto-injector (e.g. EpiPen), assist them in administering it per their prescription.',
      'Have patient lie flat with legs elevated; if breathing is labored, allow them to remain seated upright.',
      'Avoid sudden standing or walking even if symptoms improve temporarily.',
    ],
    keywords: [
      /\b(?:throat\s+closing|swollen\s+tongue|swelling\s+in\s+throat)\b/i,
      /\b(?:hives|rash)\s+(?:with\s+wheezing|with\s+difficulty\s+breathing)\b/i,
      /\b(?:allergic\s+reaction\s+to|anaphylaxis|bee\s+sting\s+reaction)\b/i,
    ],
  },
];

/**
 * Evaluates symptoms and vitals deterministically against clinical red flags.
 * Operates with 0ms LLM latency and zero network egress.
 */
export function evaluateDeterministicRedFlags(
  symptomText: string,
  vitals?: {
    hr?: number;
    bpSystolic?: number;
    bpDiastolic?: number;
    rr?: number;
    spO2?: number;
    tempF?: number;
  }
): RedFlagEvaluationResult {
  const startTime = performance.now();
  const matchedRules: RedFlagEvaluationResult['matchedRules'] = [];

  const normalizedText = symptomText.toLowerCase();

  for (const rule of DETERMINISTIC_RED_FLAG_RULES) {
    let matched = false;

    // Check textual patterns
    for (const regex of rule.keywords) {
      if (regex.test(normalizedText)) {
        matched = true;
        break;
      }
    }

    // Check objective physiological vitals
    if (!matched && vitals && rule.vitalSignsPredicate) {
      if (rule.vitalSignsPredicate(vitals)) {
        matched = true;
      }
    }

    if (matched) {
      matchedRules.push({
        id: rule.id,
        category: rule.category,
        label: rule.label,
        severity: rule.severity,
        rationale: rule.rationale,
        recommendedAction: rule.recommendedAction,
        firstAidProtocols: rule.firstAidProtocols || [],
      });
    }
  }

  const executionDuration = Math.round((performance.now() - startTime) * 100) / 100;

  return {
    isRedFlag: matchedRules.length > 0,
    matchedRules,
    primaryRecommendation:
      matchedRules.length > 0
        ? matchedRules[0].recommendedAction
        : 'No acute life-threatening red-flags detected by deterministic engine. Proceed to standard clinical triage.',
    bypassedAILatencyMs: executionDuration,
  };
}
