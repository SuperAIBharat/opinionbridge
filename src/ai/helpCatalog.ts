/**
 * OpinionBridge Verified In-App Help Catalog
 *
 * Implements deterministic in-app help routing before any model call:
 * - "About this app", "What is OpinionBridge?", "What does this do?"
 *   -> Explains the product and offers "Try a sample comparison"
 * - "How do I start?"
 *   -> Explains the first step on the current screen
 * - "Does this send my notes to the cloud?"
 *   -> Answers from current app state and explains payload-specific consent
 * - "Is this sample live AI?"
 *   -> Distinguishes precomputed walkthrough from live hybrid demo
 * - Unclear input
 *   -> Asks one focused clarification without a long feature menu
 *
 * Grounded in actual routes, enabled features, and release configuration.
 */

export interface AppHelpContext {
  currentStep?: string;
  sessionType?: 'judge_demo' | 'private_workspace' | 'precomputed_walkthrough';
  hasNotesLoaded?: boolean;
  hasReviewedEvidence?: boolean;
}

export interface InAppHelpResult {
  isHelp: boolean;
  helpTopic?: 'about_app' | 'how_to_start' | 'cloud_privacy' | 'live_sample' | 'unclear';
  directAnswer: string;
  spokenResponse: string;
  actionLabel?: string;
  action?: 'try_sample' | 'run_live_demo' | 'navigate_step' | 'open_activity' | 'clarify';
  targetStep?: string;
}

/**
 * Normalizes input text for deterministic intent matching:
 * Lowercases, strips punctuation, and collapses whitespace while preserving
 * semantic word boundaries.
 */
export function normalizeIntentText(raw: string): string {
  if (!raw) return '';
  return raw
    .trim()
    .toLowerCase()
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'’]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Looks up help intents before any model invocation.
 * Matches whole phrases or explicit help intents, never loose keywords.
 */
export function lookupInAppHelp(rawInput: string, context?: AppHelpContext): InAppHelpResult {
  const normalized = normalizeIntentText(rawInput);
  if (!normalized) {
    return {
      isHelp: false,
      directAnswer: '',
      spokenResponse: '',
    };
  }

  // 1. "About this app", "What is OpinionBridge?", "What does this do?"
  const isAboutApp =
    normalized === 'about this app' ||
    normalized === 'what is opinionbridge' ||
    normalized === 'what does this do' ||
    normalized === 'about opinionbridge' ||
    normalized === 'what is this app' ||
    normalized === 'tell me about this app' ||
    normalized === 'explain this app' ||
    normalized === 'what does opinionbridge do' ||
    normalized === 'what is the purpose of this app';

  if (isAboutApp) {
    const directAnswer =
      'OpinionBridge compares two medical consultation notes side by side. It highlights documented differences, links them to the original wording, and helps you prepare questions for your next appointment. It does not choose a diagnosis or recommend changes to care.';

    return {
      isHelp: true,
      helpTopic: 'about_app',
      directAnswer,
      spokenResponse: directAnswer,
      actionLabel: 'Try a sample comparison',
      action: 'try_sample',
    };
  }

  // 2. "How do I start?", "Where do I start?", "How does this work?"
  const isHowToStart =
    normalized === 'how do i start' ||
    normalized === 'how to start' ||
    normalized === 'where do i start' ||
    normalized === 'how does this work' ||
    normalized === 'how to begin' ||
    normalized === 'how do i use this' ||
    normalized === 'getting started';

  if (isHowToStart) {
    const step = context?.currentStep || 'input';
    let stepGuidance = 'Start by pasting Note A and Note B in Step 1, or click "Try a sample comparison" to load a pre-configured cardiology example.';
    let actionLabel = 'Try a sample comparison';
    let action: InAppHelpResult['action'] = 'try_sample';
    let targetStep = 'input';

    if (step === 'review') {
      stepGuidance = 'In Step 2, review the extracted statements from both notes to verify their clinical concepts and verbatim quotes before comparing.';
      actionLabel = 'Go to Comparison';
      action = 'navigate_step';
      targetStep = 'compare';
    } else if (step === 'compare') {
      stepGuidance = 'In Step 3, inspect the side-by-side findings, filter for timeline updates, and verify highlighted source quotes in Note A and Note B.';
      actionLabel = 'Go to Questions';
      action = 'navigate_step';
      targetStep = 'questions';
    } else if (step === 'questions') {
      stepGuidance = 'In Step 4, review and choose doctor questions based on documented differences to prepare for your upcoming visit.';
      actionLabel = 'View Discussion Sheet';
      action = 'navigate_step';
      targetStep = 'sheet';
    } else if (step === 'sheet') {
      stepGuidance = 'In Step 5, your printable doctor discussion sheet is ready. You can print or copy your questions and verified evidence.';
      actionLabel = 'Back to Comparison';
      action = 'navigate_step';
      targetStep = 'compare';
    }

    return {
      isHelp: true,
      helpTopic: 'how_to_start',
      directAnswer: stepGuidance,
      spokenResponse: stepGuidance,
      actionLabel,
      action,
      targetStep,
    };
  }

  // 3. "Does this send my notes to the cloud?", "Are my notes private?", "Is my data sent to the cloud?"
  const isCloudPrivacy =
    normalized === 'does this send my notes to the cloud' ||
    normalized === 'is this sent to the cloud' ||
    normalized === 'is my data sent to the cloud' ||
    normalized === 'are my notes private' ||
    normalized === 'does this upload my notes' ||
    normalized === 'does it send my notes to the cloud' ||
    normalized === 'is my data stored in the cloud' ||
    normalized === 'where is my data stored' ||
    normalized === 'cloud privacy';

  if (isCloudPrivacy) {
    const isPrivate = context?.sessionType !== 'judge_demo';
    const directAnswer = isPrivate
      ? 'In Private Workspace, all notes, excerpts, transcripts, and comparisons remain strictly on your device in volatile memory (ONLY_ON_DEVICE) and are never sent to the cloud or saved to Firestore. In the Judge Demo, cloud fallback is permitted only for unedited synthetic fixtures with explicit consent.'
      : 'In the Judge Demo, bundled synthetic fixtures run on-device by default with automatic cloud fallback enabled. Private notes are strictly locked to on-device memory with zero cloud egress.';

    return {
      isHelp: true,
      helpTopic: 'cloud_privacy',
      directAnswer,
      spokenResponse: directAnswer,
      actionLabel: 'View Activity Log',
      action: 'open_activity',
    };
  }

  // 4. "Is this sample live AI?", "Is this live AI?", "Is this precomputed?"
  const isLiveVsPrecomputed =
    normalized === 'is this sample live ai' ||
    normalized === 'is this live ai' ||
    normalized === 'is this precomputed' ||
    normalized === 'is this demo live' ||
    normalized === 'is this precomputed or live' ||
    normalized === 'how is the demo run';

  if (isLiveVsPrecomputed) {
    const directAnswer =
      'The precomputed walkthrough is a verified offline sample with zero network calls, labeled "Precomputed sample — no live AI". The "Run live hybrid demo" action executes real hybrid inference through Firebase AI Logic using Chrome on-device Gemini Nano with cloud fallback.';

    return {
      isHelp: true,
      helpTopic: 'live_sample',
      directAnswer,
      spokenResponse: directAnswer,
      actionLabel: 'Run live hybrid demo',
      action: 'run_live_demo',
    };
  }

  // 5. Explicit help trigger words
  const isExplicitHelpRequest =
    normalized === 'help' ||
    normalized === 'what can i ask' ||
    normalized === 'how can you help' ||
    normalized === 'what can you do';

  if (isExplicitHelpRequest) {
    const directAnswer =
      'I can explain how OpinionBridge works, review documented changes between your notes, locate source quotes, or draft neutral questions for your doctor. Would you like to try a sample comparison or ask about a specific note?';

    return {
      isHelp: true,
      helpTopic: 'unclear',
      directAnswer,
      spokenResponse: directAnswer,
      actionLabel: 'Try a sample comparison',
      action: 'try_sample',
    };
  }

  return {
    isHelp: false,
    directAnswer: '',
    spokenResponse: '',
  };
}
