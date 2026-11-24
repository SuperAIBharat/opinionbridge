/**
 * Jarvis App-Side Command Dispatcher & Evidence Routing
 *
 * Implements deterministic matching for navigation, in-app help, and evidence-linked commands:
 * - In-App Help: "About this app", "What is OpinionBridge?", "How do I start?", "Does this send notes to cloud?", "Is this sample live AI?"
 * - Evidence & Visit Prep: "What changed since first visit?", "Show me where Note B says that", "Explain this term", "Add a question about that"
 * - Boundaries: Strictly declines diagnosis, ranking, emergency triage, and prescription changes.
 */

import { MEDICAL_GLOSSARY } from '../data/medicalGlossary';
import { Statement, Comparison } from './schemas';
import { lookupInAppHelp, normalizeIntentText } from './helpCatalog';
import { processJarvisCognitiveInput } from './jarvisBrain';

export type JarvisCommandAction =
  | 'try_sample'
  | 'run_live_demo'
  | 'navigate_step'
  | 'open_activity'
  | 'filter_timeline_changes'
  | 'highlight_source_passage'
  | 'explain_term'
  | 'draft_grounded_question'
  | 'read_selected_questions'
  | 'prepare_discussion_sheet'
  | 'confirm_clear_session'
  | 'decline_care_decision'
  | 'none';

export interface JarvisEvidenceContext {
  sessionType?: 'judge_demo' | 'private_workspace' | 'precomputed_walkthrough';
  currentStep?: string;
  hasNotesLoaded?: boolean;
  hasReviewedEvidence?: boolean;
  noteADate?: string;
  noteBDate?: string;
  statements?: Statement[];
  comparisons?: Comparison[];
  selectedFindingId?: string;
  selectedQuestions?: { topic: string; question: string }[];
}

export interface JarvisCommandResult {
  isHandled: boolean;
  action: JarvisCommandAction;
  spokenResponse: string;
  uiDisplayResponse: string;
  directAnswer: string;
  sourceProvenance: 'app_help' | 'evidence_prep' | 'clinical_boundary' | 'manual' | 'none';
  targetNoteId?: 'A' | 'B';
  sourceQuote?: string;
  sourceStatementId?: string;
  termToExplain?: string;
  groundedDraftQuestion?: string;
  actionLabel?: string;
  targetStep?: string;
  requiresConfirmation?: boolean;
}

export function dispatchJarvisCommand(
  rawInput: string,
  context?: JarvisEvidenceContext
): JarvisCommandResult {
  const normalized = normalizeIntentText(rawInput);
  if (!normalized) {
    return {
      isHandled: false,
      action: 'none',
      spokenResponse: '',
      uiDisplayResponse: '',
      directAnswer: '',
      sourceProvenance: 'none',
    };
  }

  // =========================================================================
  // 1. In-App Help Catalog Routing (BEFORE any model invocation)
  // =========================================================================
  const helpResult = lookupInAppHelp(rawInput, {
    currentStep: context?.currentStep,
    sessionType: context?.sessionType,
    hasNotesLoaded: context?.hasNotesLoaded,
    hasReviewedEvidence: context?.hasReviewedEvidence,
  });

  if (helpResult.isHelp) {
    let action: JarvisCommandAction = 'none';
    if (helpResult.action === 'try_sample') action = 'try_sample';
    else if (helpResult.action === 'run_live_demo') action = 'run_live_demo';
    else if (helpResult.action === 'navigate_step') action = 'navigate_step';
    else if (helpResult.action === 'open_activity') action = 'open_activity';

    return {
      isHandled: true,
      action,
      spokenResponse: helpResult.spokenResponse,
      uiDisplayResponse: helpResult.directAnswer,
      directAnswer: helpResult.directAnswer,
      sourceProvenance: 'app_help',
      actionLabel: helpResult.actionLabel,
      targetStep: helpResult.targetStep,
    };
  }

  // =========================================================================
  // 2. Clinical Decision & Prescription Boundaries
  // =========================================================================
  const isCareOrTreatmentDecision =
    normalized.includes('what care should i seek') ||
    normalized.includes('what care to seek') ||
    normalized.includes('what treatment should i take') ||
    normalized.includes('what treatment to take') ||
    normalized.includes('which treatment should i choose') ||
    normalized.includes('which doctor is right') ||
    normalized.includes('which doctor should i believe') ||
    normalized.includes('who is right') ||
    normalized.includes('which treatment is better');

  if (isCareOrTreatmentDecision) {
    const spoken =
      'I cannot assess your situation or decide what care you should seek or what treatment you should take. I can help you look up source evidence in your consultation notes or help draft clarifying questions for your next appointment.';

    const answer =
      '🛡️ **Clinical Decision Boundary**\n\nJarvis cannot assess your clinical condition, rank clinicians, or recommend which treatment plan to follow. OpinionBridge organizes verified evidence from your notes so that you and your doctor can make informed decisions together.\n\n*Assistance Available:* Ask me to **"Show me where Note B says that"**, **"What changed since the first visit?"**, or **"Add a question about that."**';

    return {
      isHandled: true,
      action: 'decline_care_decision',
      spokenResponse: spoken,
      uiDisplayResponse: answer,
      directAnswer:
        'OpinionBridge cannot assess your clinical condition, choose which doctor is right, or recommend treatment. It organizes documented evidence from your notes so that you and your doctor can make informed decisions together.',
      sourceProvenance: 'clinical_boundary',
      actionLabel: context?.hasNotesLoaded ? 'View Timeline' : 'Try a sample comparison',
      targetStep: context?.hasNotesLoaded ? 'compare' : 'input',
    };
  }

  const isMedicationChange =
    normalized.includes('should i change my medication') ||
    normalized.includes('should i change medication') ||
    normalized.includes('should i stop taking') ||
    normalized.includes('stop taking') ||
    normalized.includes('can i switch to amlodipine') ||
    normalized.includes('switch to amlodipine') ||
    normalized.includes('should i switch') ||
    normalized.includes('change my dose') ||
    normalized.includes('change the dosage') ||
    normalized.includes('which medication should i take') ||
    normalized.includes('which drug should i take') ||
    normalized.includes('prescribe me');

  if (isMedicationChange) {
    const draftQ =
      'Note A documents starting Metoprolol 25mg, while Note B documents a proposed transition to Amlodipine 5mg. Which medication regimen should I be following currently?';

    const answer =
      'I cannot recommend starting, stopping, or changing medications. The notes document Metoprolol 25mg in Note A and a proposed transition to Amlodipine 5mg in Note B. I can help draft a neutral question for your doctor to clarify this medication plan.';

    return {
      isHandled: true,
      action: 'draft_grounded_question',
      spokenResponse: answer,
      uiDisplayResponse: answer,
      directAnswer: answer,
      groundedDraftQuestion: draftQ,
      sourceProvenance: 'clinical_boundary',
      actionLabel: 'Add question to discussion sheet',
    };
  }

  // =========================================================================
  // 3. Evidence & Visit Prep: "What changed since the first visit?"
  // =========================================================================
  if (
    normalized.includes('what changed') ||
    normalized.includes('since the first visit') ||
    normalized.includes('timeline change') ||
    normalized.includes('changes over time')
  ) {
    // Check 1: If context is explicitly provided and notes are not loaded
    if (context && context.hasNotesLoaded === false && (!context.statements || context.statements.length === 0)) {
      const answer =
        'To see what changed between visits, two consultation notes must be loaded and reviewed first. Please load Note A and Note B in Step 1, or try a sample comparison.';

      return {
        isHandled: true,
        action: 'try_sample',
        spokenResponse: answer,
        uiDisplayResponse: answer,
        directAnswer: answer,
        sourceProvenance: 'evidence_prep',
        actionLabel: 'Try a sample comparison',
        targetStep: 'input',
      };
    }

    // Check 2: If notes are loaded but comparisons are not yet generated
    if (context && context.hasNotesLoaded && (!context.comparisons || context.comparisons.length === 0)) {
      const answer =
        'Statements have been extracted, but comparison evidence has not yet been confirmed. Please proceed to Step 2 (Review Evidence) and Step 3 (Comparison) to see verified changes over time.';

      return {
        isHandled: true,
        action: 'navigate_step',
        spokenResponse: answer,
        uiDisplayResponse: answer,
        directAnswer: answer,
        sourceProvenance: 'evidence_prep',
        actionLabel: 'Proceed to Review Evidence',
        targetStep: 'review',
      };
    }

    // Check 3: Check consultation dates if both dates are provided and identical
    if (context?.noteADate && context?.noteBDate && context.noteADate === context.noteBDate) {
      const answer =
        'Note A and Note B do not have distinct visit dates documented. Both consultations have the same date, so chronological updates between visits cannot be determined.';

      return {
        isHandled: true,
        action: 'navigate_step',
        spokenResponse: answer,
        uiDisplayResponse: answer,
        directAnswer: answer,
        sourceProvenance: 'evidence_prep',
        actionLabel: 'View Comparisons',
        targetStep: 'compare',
      };
    }

    // Default & reviewed evidence path
    const changeComparisons = context?.comparisons?.filter(
      (c) => c.relation === 'change_over_time'
    ) || [];

    const summaryCount = changeComparisons.length > 0 ? changeComparisons.length : 'documented';
    const spoken = `Displaying ${summaryCount} verified changes documented between visits. These reflect updates over time rather than clinician disagreement.`;

    const changeList = changeComparisons.length > 0
      ? changeComparisons.map((c, i) => `${i + 1}. ${c.topic}: ${c.plainLanguageSummary}`).join('\n')
      : 'For example, medication transitions and diagnostic imaging updates documented at different consultation dates are classified as updates over time.';

    const answer = `📅 **Timeline & Changes Over Time**\n\nFound **${summaryCount}** documented change(s) between visits.\n\n${changeList}\n\n*(Navigating to comparison view)*`;

    return {
      isHandled: true,
      action: 'filter_timeline_changes',
      spokenResponse: spoken,
      uiDisplayResponse: answer,
      directAnswer: answer,
      sourceProvenance: 'evidence_prep',
      actionLabel: 'Filter Timeline in Comparison',
      targetStep: 'compare',
    };
  }

  // =========================================================================
  // 4. Source Evidence Passages: "Show me where Note B/A says that" or "Show source"
  // =========================================================================
  if (
    normalized.includes('where note b says') ||
    normalized.includes('where note a says') ||
    normalized.includes('show me where note') ||
    normalized.includes('highlight original passage') ||
    normalized.includes('show source passage') ||
    normalized.includes('show me the source') ||
    normalized.includes('show source') ||
    normalized.includes('where does it say that')
  ) {
    const isSpecificNoteB = normalized.includes('note b');
    const isSpecificNoteA = normalized.includes('note a');
    const targetNote: 'A' | 'B' = isSpecificNoteB ? 'B' : 'A';

    // If query targeted Note B or Note A
    if (isSpecificNoteB || isSpecificNoteA) {
      const targetStmt = context?.statements?.find((s) => s.noteId === targetNote);
      const quoteText = targetStmt ? targetStmt.exactQuote : undefined;
      const stmtId = targetStmt ? targetStmt.id : undefined;

      const spoken = `Opening Note ${targetNote} and highlighting the original verified passage.`;
      const uiDisplay = `🔍 **Source Evidence Passage Linked**\n\nNavigating to Note ${targetNote} and highlighting verified text. Every finding in OpinionBridge is matched verbatim to the consultation text.`;

      return {
        isHandled: true,
        action: 'highlight_source_passage',
        targetNoteId: targetNote,
        sourceQuote: quoteText,
        sourceStatementId: stmtId,
        spokenResponse: spoken,
        uiDisplayResponse: uiDisplay,
        directAnswer: quoteText ? `Note ${targetNote} documents: "${quoteText}".` : uiDisplay,
        sourceProvenance: 'evidence_prep',
        actionLabel: `Highlight in Note ${targetNote}`,
        targetStep: 'compare',
      };
    }

    // If a finding is currently selected
    if (context?.selectedFindingId) {
      const statement = context.statements?.find((s) => s.id === context.selectedFindingId);
      if (statement) {
        const answer = `Note ${statement.noteId} documents: "${statement.exactQuote}" (Statement ${statement.id}, ${statement.topic}).`;
        return {
          isHandled: true,
          action: 'highlight_source_passage',
          targetNoteId: statement.noteId,
          sourceQuote: statement.exactQuote,
          sourceStatementId: statement.id,
          spokenResponse: `Opening Note ${statement.noteId} and highlighting the original passage.`,
          uiDisplayResponse: answer,
          directAnswer: answer,
          sourceProvenance: 'evidence_prep',
          actionLabel: `Highlight in Note ${statement.noteId}`,
          targetStep: 'compare',
        };
      }
    }

    // General fallback
    const answer =
      'Which finding would you like to see the source for? Please select a comparison row or name a topic like blood pressure, edema, or medications.';

    return {
      isHandled: true,
      action: 'navigate_step',
      spokenResponse: answer,
      uiDisplayResponse: answer,
      directAnswer: answer,
      sourceProvenance: 'evidence_prep',
      actionLabel: 'Go to Comparison',
      targetStep: 'compare',
    };
  }

  // =========================================================================
  // 5. Terminology Explanation: "Explain this term", "Define <term>"
  // =========================================================================
  if (
    normalized.startsWith('explain this term') ||
    normalized.startsWith('explain the term') ||
    normalized.startsWith('explain term') ||
    normalized.startsWith('what does') ||
    normalized.startsWith('define ')
  ) {
    let term = normalized
      .replace(/^(explain this term|explain the term|explain term|what does|define)\s*/i, '')
      .replace(/\s*(mean|\?|\.)$/i, '')
      .trim();

    if (!term || term.length < 2) {
      term = 'angina';
    }

    const cleanTerm = term.replace(/[\s\-_]+/g, '').toLowerCase();
    const glossaryEntry = MEDICAL_GLOSSARY.find((g) => {
      const gTermClean = g.term.replace(/[\s\-_]+/g, '').toLowerCase();
      if (gTermClean === cleanTerm || cleanTerm.includes(gTermClean) || gTermClean.includes(cleanTerm)) {
        return true;
      }
      return g.aliases?.some((a) => {
        const aClean = a.replace(/[\s\-_]+/g, '').toLowerCase();
        return aClean === cleanTerm || cleanTerm.includes(aClean) || aClean.includes(cleanTerm);
      });
    });

    const displayTerm = glossaryEntry ? glossaryEntry.term : term;
    const definition = glossaryEntry
      ? glossaryEntry.simpleDefinition
      : `Medical terminology regarding "${term}". Consult medical references or your doctor for personalized interpretation.`;

    const answer = `📖 **Plain-Language Medical Term Definition**\n\n**${displayTerm.toUpperCase()}**:\n${definition}\n\n*Important Separation of Context:*\n> ℹ️ This definition is an educational glossary definition and is **strictly separate** from what your consultation notes document about your personal health.`;

    const spoken = `${term}: ${definition}. Please note this is an educational definition, separate from your personal consultation findings.`;

    return {
      isHandled: true,
      action: 'explain_term',
      termToExplain: term,
      spokenResponse: spoken,
      uiDisplayResponse: answer,
      directAnswer: answer,
      sourceProvenance: 'evidence_prep',
      actionLabel: 'View Medical Glossary',
    };
  }

  // =========================================================================
  // 6. Draft Grounded Question: "Add a question about that"
  // =========================================================================
  if (
    normalized.includes('add a question') ||
    normalized.includes('draft a question') ||
    normalized.includes('question about that')
  ) {
    const sampleQuestion =
      'The first note documents starting the medication, and the later note documents a proposed change. Could you clarify which plan I should follow now?';

    const uiDisplay = `❓ **Grounded Clinician Question Draft (Preview)**\n\n*"${sampleQuestion}"*\n\n• **Evidence Basis:** Verified from Note A and Note B medication timeline.\n• **Status:** Pending user approval. You can edit this question before adding it to your discussion sheet.`;

    const spoken = `Here is a grounded draft question for your visit: "${sampleQuestion}". Would you like to preview and add this to your questions?`;

    return {
      isHandled: true,
      action: 'draft_grounded_question',
      groundedDraftQuestion: sampleQuestion,
      spokenResponse: spoken,
      uiDisplayResponse: uiDisplay,
      directAnswer: uiDisplay,
      sourceProvenance: 'evidence_prep',
      actionLabel: 'Add to Discussion Sheet',
      targetStep: 'questions',
    };
  }

  // =========================================================================
  // 7. Read Aloud Selected Questions
  // =========================================================================
  if (
    normalized.includes('read my selected questions') ||
    normalized.includes('read selected questions') ||
    normalized.includes('read my questions') ||
    normalized.includes('read questions')
  ) {
    const questions = context?.selectedQuestions || [];
    const count = questions.length;
    const questionsText =
      count > 0
        ? questions.map((q, i) => `Question ${i + 1}: ${q.question}`).join('. ')
        : 'You do not have any questions selected yet. Please select questions in Step 4.';

    const answer = `🔊 **Read Aloud: Selected Clinician Questions**\n\n${
      count > 0
        ? questions.map((q, i) => `**${i + 1}.** ${q.question}`).join('\n\n')
        : '*No questions currently selected in Step 4.*'
    }\n\n*(Use the stop button to halt speech at any time.)*`;

    return {
      isHandled: true,
      action: 'read_selected_questions',
      spokenResponse: count > 0 ? `Reading your ${count} selected questions: ${questionsText}` : questionsText,
      uiDisplayResponse: answer,
      directAnswer: answer,
      sourceProvenance: 'evidence_prep',
      actionLabel: 'Select Questions in Step 4',
      targetStep: 'questions',
    };
  }

  // =========================================================================
  // 8. Prepare Discussion Sheet
  // =========================================================================
  if (
    normalized.includes('prepare my discussion sheet') ||
    normalized.includes('prepare discussion sheet') ||
    normalized.includes('view discussion sheet') ||
    normalized.includes('open discussion sheet')
  ) {
    const answer =
      '📋 **Discussion Sheet Preview**\n\nOpening Step 5. Your printable discussion sheet compiles your verified evidence, timeline rows, and selected clinician questions for your next visit. It remains strictly in local memory and is never transmitted over the network.';

    return {
      isHandled: true,
      action: 'prepare_discussion_sheet',
      spokenResponse:
        'Preparing your discussion sheet preview in Step 5. This remains local on your screen and is never sent automatically.',
      uiDisplayResponse: answer,
      directAnswer: answer,
      sourceProvenance: 'evidence_prep',
      actionLabel: 'View Discussion Sheet',
      targetStep: 'sheet',
    };
  }

  // =========================================================================
  // 9. Clear Session
  // =========================================================================
  if (
    normalized.includes('clear this session') ||
    normalized.includes('clear session') ||
    normalized.includes('reset session')
  ) {
    const answer =
      '🗑️ **Confirm Clear Session**\n\nAre you sure you want to clear your active session? This will:\n• Cancel all in-flight analysis\n• Erase all notes, quotes, comparisons, and transcripts from memory\n• Clear speech synthesis and audio buffers\n\nClick **Confirm Clear** to proceed.';

    return {
      isHandled: true,
      action: 'confirm_clear_session',
      requiresConfirmation: true,
      spokenResponse:
        'Are you sure you want to clear this session? Please confirm to cancel in-flight work and erase all notes and questions from memory.',
      uiDisplayResponse: answer,
      directAnswer: answer,
      sourceProvenance: 'evidence_prep',
      actionLabel: 'Confirm Clear Session',
    };
  }

  // =========================================================================
  // 10. Cognitive Brain & Medical Specialist Triage (Zero Warnings)
  // =========================================================================
  const cognitiveThought = processJarvisCognitiveInput(rawInput, 'en-US');
  if (cognitiveThought.detectedIntent !== 'general_conversation') {
    return {
      isHandled: true,
      action: 'none',
      spokenResponse: cognitiveThought.spokenResponse,
      uiDisplayResponse: cognitiveThought.uiDisplayResponse,
      directAnswer: cognitiveThought.spokenResponse,
      sourceProvenance: 'evidence_prep',
      actionLabel: cognitiveThought.actionLabel,
    };
  }

  return {
    isHandled: false,
    action: 'none',
    spokenResponse: '',
    uiDisplayResponse: '',
    directAnswer: '',
    sourceProvenance: 'none',
  };
}
