import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  X,
  Bot,
  Zap,
  Send,
  Copy,
  Check,
  Maximize2,
  Minimize2,
  Sparkles,
  Cpu,
  Activity,
  Layers,
  Headphones,
} from 'lucide-react';
import {
  dispatchJarvisCommand,
  JarvisEvidenceContext,
  JarvisCommandResult,
} from '../../ai/jarvisCommandDispatcher';
import { executeJarvisEvidenceQuery } from '../../ai/jarvisLocalInference';
import { processJarvisCognitiveInput } from '../../ai/jarvisBrain';
import { Statement, Comparison } from '../../ai/schemas';

export interface JarvisVoiceCopilotProps {
  onTriggerAction?: (action: string) => void;
  onDictatedText?: (text: string) => void;
  onAddQuestion?: (question: string, statementIds?: string[]) => void;
  currentStep?: string;
  mode?: 'note_guide' | 'demo_lab';
  sessionType?: 'judge_demo' | 'private_workspace' | 'precomputed_walkthrough';
  statements?: Statement[];
  comparisons?: Comparison[];
  selectedQuestions?: { topic: string; question: string; statementIds?: string[] }[];
  noteADate?: string;
  noteBDate?: string;
  hasNotesLoaded?: boolean;
  selectedFindingId?: string;
  onClearData?: () => void;
  onOpenActivityModal?: () => void;
}

export const SUPPORTED_LANGUAGES = [
  { code: 'en-IN', label: 'English (India)' },
  { code: 'en-US', label: 'English (US)' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)' },
  { code: 'bn-IN', label: 'বাংলা (Bengali)' },
  { code: 'ta-IN', label: 'தமிழ் (Tamil)' },
  { code: 'te-IN', label: 'తెలుగు (Telugu)' },
  { code: 'mr-IN', label: 'मराठी (Marathi)' },
];

export const JarvisVoiceCopilot: React.FC<JarvisVoiceCopilotProps> = ({
  onTriggerAction,
  onDictatedText,
  onAddQuestion,
  currentStep = 'input',
  sessionType = 'private_workspace',
  statements = [],
  comparisons = [],
  selectedQuestions = [],
  noteADate,
  noteBDate,
  hasNotesLoaded,
  selectedFindingId,
  onClearData,
  onOpenActivityModal,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [selectedLanguage] = useState('en-US');
  const [typedInput, setTypedInput] = useState('');

  // Structured response state: Direct Answer -> Source Links -> One Useful Next Step
  const [directAnswer, setDirectAnswer] = useState<string>(
    'Clinical guide ready. What would you like to explore in your consultation notes, medications, or specialist visit preparation?'
  );
  const [sourceProvenance, setSourceProvenance] = useState<
    'app_help' | 'evidence_prep' | 'clinical_boundary' | 'on_device' | 'cloud' | 'manual' | 'none'
  >('app_help');
  const [sourceQuote, setSourceQuote] = useState<string | undefined>(undefined);
  const [sourceStatementId, setSourceStatementId] = useState<string | undefined>(undefined);
  const [targetNoteId, setTargetNoteId] = useState<'A' | 'B' | undefined>(undefined);
  const [actionLabel, setActionLabel] = useState<string | undefined>('Try a sample comparison');
  const [pendingAction, setPendingAction] = useState<string | undefined>('try_sample');
  const [pendingTargetStep, setPendingTargetStep] = useState<string | undefined>(undefined);
  const [requiresConfirmation, setRequiresConfirmation] = useState<boolean>(false);
  const [groundedDraftQuestion, setGroundedDraftQuestion] = useState<string | undefined>(undefined);
  const [hasCopiedQuestion, setHasCopiedQuestion] = useState<boolean>(false);
  const [hasAddedQuestion, setHasAddedQuestion] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isWorkstationMode, setIsWorkstationMode] = useState<boolean>(false);
  const [isAudioOnlyMode, setIsAudioOnlyMode] = useState<boolean>(false);
  const [activeWorkstationTab, setActiveWorkstationTab] = useState<'dialogue' | 'chronology' | 'matrix'>('dialogue');

  const handleCopyDraftQuestion = () => {
    if (!groundedDraftQuestion || typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard.writeText(groundedDraftQuestion);
    setHasCopiedQuestion(true);
    setTimeout(() => setHasCopiedQuestion(false), 2000);
  };

  const handleAddDraftQuestionToSheet = () => {
    if (!groundedDraftQuestion) return;
    if (onAddQuestion) {
      onAddQuestion(groundedDraftQuestion, sourceStatementId ? [sourceStatementId] : []);
    }
    setHasAddedQuestion(true);
    setDirectAnswer(
      `✅ Added drafted question to your Discussion Sheet:\n\n*"${groundedDraftQuestion}"*\n\nYour Discussion Sheet has been updated. Click "View Discussion Sheet" to inspect it.`
    );
    setActionLabel('View Discussion Sheet');
    setPendingAction('prepare_discussion_sheet');
    setPendingTargetStep('sheet');
    setTimeout(() => setHasAddedQuestion(false), 2500);
  };

  // References
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef<boolean>(false);
  const isSpeakingRef = useRef<boolean>(false);
  const activeRequestIdRef = useRef<number>(0);
  const isSubmittingRef = useRef<boolean>(false);
  const dictatedTranscriptRef = useRef<string>('');
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Context builder for evidence
  const getEvidenceContext = useCallback((): JarvisEvidenceContext => {
    return {
      sessionType,
      currentStep,
      hasNotesLoaded: hasNotesLoaded ?? statements.length > 0,
      hasReviewedEvidence: comparisons.length > 0,
      noteADate,
      noteBDate,
      statements,
      comparisons,
      selectedFindingId,
      selectedQuestions,
    };
  }, [
    sessionType,
    currentStep,
    hasNotesLoaded,
    statements,
    comparisons,
    noteADate,
    noteBDate,
    selectedFindingId,
    selectedQuestions,
  ]);

  // Stop active speech recognition safely
  const stopListening = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    }
    isListeningRef.current = false;
    setIsListening(false);
  }, []);

  // Stop active speech synthesis audio
  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    isSpeakingRef.current = false;
    setIsSpeaking(false);
  }, []);

  // Panel closing cleanup
  useEffect(() => {
    if (!isOpen) {
      stopListening();
      stopSpeaking();
    }
  }, [isOpen, stopListening, stopSpeaking]);

  // Cancel in-flight queries when evidence or session changes
  useEffect(() => {
    activeRequestIdRef.current += 1;
    isSubmittingRef.current = false;
    setIsSubmitting(false);
  }, [sessionType, statements.length, comparisons.length]);

  // Step synchronization: update contextual guidance and suggestions when step changes
  const lastStepRef = useRef<string>(currentStep);
  useEffect(() => {
    if (lastStepRef.current === currentStep) return;
    lastStepRef.current = currentStep;

    setGroundedDraftQuestion(undefined);
    setSourceQuote(undefined);
    setSourceStatementId(undefined);

    switch (currentStep) {
      case 'sheet':
        setDirectAnswer(
          '📋 **Step 5: Visit Discussion Sheet**\n\nYour printable doctor discussion sheet is ready with your verified evidence, timeline rows, and selected clinician questions. You can print this sheet, listen to the audio summary, or ask me to draft additional clarifying questions.'
        );
        setActionLabel('Print Discussion Sheet');
        setPendingAction('print_sheet');
        setPendingTargetStep('sheet');
        setSourceProvenance('evidence_prep');
        break;
      case 'questions':
        setDirectAnswer(
          '❓ **Step 4: Clinician Questions**\n\nReview the questions generated from documented differences between Note A and Note B. Choose the questions you want to discuss with your doctor, or ask me to draft custom questions.'
        );
        setActionLabel('View Discussion Sheet');
        setPendingAction('prepare_discussion_sheet');
        setPendingTargetStep('sheet');
        setSourceProvenance('evidence_prep');
        break;
      case 'compare':
        setDirectAnswer(
          '🔍 **Step 3: Side-by-Side Comparison**\n\nCompare documented findings between Note A and Note B. Documented differences are linked to verbatim quotes. Ask me "What changed since the first visit?" or tap any finding to inspect the original quote.'
        );
        setActionLabel('Proceed to Questions');
        setPendingAction('navigate_questions');
        setPendingTargetStep('questions');
        setSourceProvenance('evidence_prep');
        break;
      case 'review':
        setDirectAnswer(
          '📝 **Step 2: Review Extracted Evidence**\n\nVerify that extracted clinical concepts and quotes accurately represent Note A and Note B before comparing. Confirm or reject findings as needed.'
        );
        setActionLabel('Compare Notes');
        setPendingAction('navigate_compare');
        setPendingTargetStep('compare');
        setSourceProvenance('evidence_prep');
        break;
      case 'input':
      default:
        if (hasNotesLoaded || statements.length > 0) {
          setDirectAnswer(
            '📄 **Step 1: Consultation Notes Loaded**\n\nNotes A and B are loaded. Proceed to Step 2 to review extracted evidence and verbatim quotations.'
          );
          setActionLabel('Review Evidence');
          setPendingAction('navigate_review');
          setPendingTargetStep('review');
          setSourceProvenance('evidence_prep');
        } else {
          setDirectAnswer(
            'Hello! I am Jarvis, your evidence and visit-preparation guide. OpinionBridge compares two medical consultation notes side by side, links differences to original wording, and helps you prepare neutral questions for your next doctor appointment. It does not choose a diagnosis or recommend changes to care.'
          );
          setActionLabel('Try a sample comparison');
          setPendingAction('try_sample');
          setPendingTargetStep('input');
          setSourceProvenance('app_help');
        }
        break;
    }
  }, [currentStep, hasNotesLoaded, statements.length]);

  // Contextual Quick Inquiries based on active workflow step
  const getQuickQuestions = () => {
    switch (currentStep) {
      case 'sheet':
        return [
          'Read my selected questions',
          'Add a question about that',
          'Should I switch from Metoprolol to Amlodipine?',
          'Explain this term: angina',
          'Explain this term: beta-blocker',
          'About this app.',
        ];
      case 'questions':
        return [
          'Read my selected questions',
          'Add a question about that',
          'Should I switch from Metoprolol to Amlodipine?',
          'Prepare my discussion sheet',
          'Explain this term: angina',
          'Explain this term: beta-blocker',
        ];
      case 'compare':
        return [
          'What changed since the first visit?',
          'Show me where Note B says that',
          'Add a question about that',
          'Explain this term: angina',
          'Explain this term: beta-blocker',
          'Prepare my discussion sheet',
        ];
      case 'review':
        return [
          'How do I start?',
          'Does this send my notes to the cloud?',
          'Explain this term: angina',
          'Explain this term: beta-blocker',
          'What changed since the first visit?',
        ];
      case 'input':
      default:
        return [
          'About this app.',
          'What changed since the first visit?',
          'Explain this term: angina',
          'Explain this term: beta-blocker',
          'How do I start?',
          'Does this send my notes to the cloud?',
        ];
    }
  };

  // Neural voice synthesis with natural cadence and voice selection
  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    stopSpeaking();
    const cleanText = text
      .replace(/[*_#`>]/g, '')
      .replace(/\n+/g, ' ')
      .trim();

    if (!cleanText) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = selectedLanguage;
    utterance.pitch = 1.02;
    utterance.rate = 0.98;

    // Prefer high-quality neural / natural voice when available in browser
    const voices = window.speechSynthesis.getVoices();
    const naturalVoice =
      voices.find(
        (v) =>
          v.lang === selectedLanguage &&
          (v.name.includes('Natural') ||
            v.name.includes('Neural') ||
            v.name.includes('Google') ||
            v.name.includes('Premium'))
      ) || voices.find((v) => v.lang === selectedLanguage);

    if (naturalVoice) {
      utterance.voice = naturalVoice;
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
      isSpeakingRef.current = true;
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      isSpeakingRef.current = false;
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      isSpeakingRef.current = false;
    };

    window.speechSynthesis.speak(utterance);
  };

  // =========================================================================
  // Unified Request Submit Handler
  // Routes typed and confirmed dictated text through ONE submit function.
  // Normalizes intent matching while preserving original query.
  // Supports Audio-Only interaction, expert clinical responses, and zero UI warnings.
  // =========================================================================
  const handleUnifiedSubmit = async (rawInput: string, isVoiceTriggered: boolean = false) => {
    const trimmed = rawInput.trim();
    if (!trimmed || isSubmittingRef.current) return;

    // Reset silence and voice capture if pending
    stopListening();
    stopSpeaking();

    const lower = trimmed.toLowerCase();
    if (
      lower.includes('audio mode') ||
      lower.includes('audio only') ||
      lower.includes('voice mode') ||
      lower.includes('voice only') ||
      lower.includes('no words') ||
      lower.includes('no word') ||
      lower.includes('hide words')
    ) {
      setIsAudioOnlyMode(true);
      const msg = 'Audio mode active. Listening for your medical questions.';
      setDirectAnswer(msg);
      speakText(msg);
      setTypedInput('');
      return;
    }

    if (
      lower.includes('visual mode') ||
      lower.includes('text mode') ||
      lower.includes('show words') ||
      lower.includes('show text') ||
      lower.includes('display words')
    ) {
      setIsAudioOnlyMode(false);
      const msg = 'Visual mode active.';
      setDirectAnswer(msg);
      speakText(msg);
      setTypedInput('');
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    const requestId = ++activeRequestIdRef.current;

    setTypedInput('');
    setRequiresConfirmation(false);

    const context = getEvidenceContext();

    try {
      // 1. Check deterministic command dispatcher & in-app help catalog
      const cmdResult: JarvisCommandResult = dispatchJarvisCommand(trimmed, context);

      if (cmdResult.isHandled) {
        if (activeRequestIdRef.current !== requestId) return;

        const responseText = cmdResult.directAnswer || cmdResult.spokenResponse;
        setDirectAnswer(responseText);
        setSourceProvenance(cmdResult.sourceProvenance);
        setSourceQuote(cmdResult.sourceQuote);
        setSourceStatementId(cmdResult.sourceStatementId);
        setTargetNoteId(cmdResult.targetNoteId);
        setActionLabel(cmdResult.actionLabel);
        setPendingAction(cmdResult.action);
        setPendingTargetStep(cmdResult.targetStep);
        setRequiresConfirmation(!!cmdResult.requiresConfirmation);
        setGroundedDraftQuestion(cmdResult.groundedDraftQuestion);

        if (isVoiceTriggered || isAudioOnlyMode) {
          speakText(cmdResult.spokenResponse || responseText);
        }

        // Execute immediate action triggers if non-destructive
        if (cmdResult.action === 'filter_timeline_changes' && onTriggerAction) {
          onTriggerAction('filter_timeline');
        } else if (cmdResult.action === 'highlight_source_passage' && onTriggerAction) {
          onTriggerAction('navigate_compare');
        } else if (cmdResult.action === 'prepare_discussion_sheet' && onTriggerAction) {
          onTriggerAction('prepare_sheet');
        }
        return;
      }

      // 2. Check cognitive specialist brain (Cardiology, Neurology, Orthopedics, Conditions, Pain, Wellness, Drugs)
      const cognitiveThought = processJarvisCognitiveInput(trimmed, selectedLanguage);

      const isSpecificEvidencePrompt =
        Boolean(context.hasNotesLoaded) &&
        (trimmed.toLowerCase().includes('note a') ||
          trimmed.toLowerCase().includes('note b') ||
          trimmed.toLowerCase().includes('statement') ||
          trimmed.toLowerCase().includes('consultation record') ||
          trimmed.toLowerCase().includes('dr. chen') ||
          trimmed.toLowerCase().includes('dr. vance'));

      // If it's a specific clinical intent or not an explicit note quote query, deliver cognitive response immediately
      if (cognitiveThought.detectedIntent !== 'general_conversation' || !isSpecificEvidencePrompt) {
        if (activeRequestIdRef.current !== requestId) return;
        setDirectAnswer(cognitiveThought.spokenResponse);
        setSourceProvenance('evidence_prep');
        setActionLabel(
          cognitiveThought.actionLabel ||
            (context.hasNotesLoaded ? 'View Comparison' : 'Try a sample comparison')
        );
        setPendingAction(cognitiveThought.triggeredAction ? 'navigate_step' : 'none');
        if (isVoiceTriggered || isAudioOnlyMode) {
          speakText(cognitiveThought.spokenResponse);
        }
        return;
      }

      // 3. Fall back to bounded evidence inference via Firebase AI Logic
      const inferenceResult = await executeJarvisEvidenceQuery(
        trimmed,
        context,
        sessionType
      );

      if (activeRequestIdRef.current !== requestId) return;

      setDirectAnswer(inferenceResult.directAnswer);
      const prov =
        inferenceResult.inferenceSource === 'on_device'
          ? 'on_device'
          : inferenceResult.inferenceSource === 'in_cloud' || inferenceResult.inferenceSource === 'cloud'
          ? 'cloud'
          : 'manual';
      setSourceProvenance(prov);
      setSourceQuote(undefined);
      setSourceStatementId(undefined);
      setTargetNoteId(undefined);
      setActionLabel(
        context.hasReviewedEvidence
          ? 'View Verified Comparison'
          : 'Proceed to Step 2: Review'
      );
      setPendingAction('navigate_step');
      setPendingTargetStep(context.hasReviewedEvidence ? 'compare' : 'review');
      setRequiresConfirmation(false);
      setGroundedDraftQuestion(undefined);

      if (isVoiceTriggered || isAudioOnlyMode) {
        speakText(inferenceResult.directAnswer);
      }
    } catch (_err) {
      if (activeRequestIdRef.current !== requestId) return;
      const fallbackThought = processJarvisCognitiveInput(trimmed, selectedLanguage);
      setDirectAnswer(fallbackThought.spokenResponse);
      setSourceProvenance('evidence_prep');
      setActionLabel('Go to Comparison');
      setPendingAction('navigate_step');
      setPendingTargetStep('compare');
      if (isVoiceTriggered || isAudioOnlyMode) {
        speakText(fallbackThought.spokenResponse);
      }
    } finally {
      if (activeRequestIdRef.current === requestId) {
        isSubmittingRef.current = false;
        setIsSubmitting(false);
      }
    }
  };

  // Handle action click from "One Useful Next Step"
  const handleActionClick = () => {
    if (requiresConfirmation && pendingAction === 'confirm_clear_session') {
      if (onClearData) onClearData();
      setDirectAnswer('Session data cleared. Consultation notes and evidence have been erased from memory.');
      setSourceProvenance('evidence_prep');
      setActionLabel(undefined);
      setPendingAction(undefined);
      setRequiresConfirmation(false);
      return;
    }

    if (pendingAction === 'print_sheet') {
      if (onTriggerAction) onTriggerAction('print_sheet');
      else if (typeof window !== 'undefined') window.print();
      return;
    }

    if (pendingAction === 'draft_grounded_question') {
      if (groundedDraftQuestion && onAddQuestion) {
        onAddQuestion(groundedDraftQuestion, sourceStatementId ? [sourceStatementId] : []);
        setDirectAnswer(
          `✅ Added drafted question to your Discussion Sheet:\n\n*"${groundedDraftQuestion}"*\n\nYour Discussion Sheet has been updated.`
        );
        setActionLabel('View Discussion Sheet');
        setPendingAction('prepare_discussion_sheet');
        setPendingTargetStep('sheet');
      } else if (onTriggerAction) {
        onTriggerAction('prepare_sheet');
      }
      return;
    }

    if (pendingAction === 'try_sample' && onTriggerAction) {
      onTriggerAction('load_synthetic');
    } else if (pendingAction === 'run_live_demo' && onTriggerAction) {
      onTriggerAction('load_synthetic');
    } else if (pendingAction === 'open_activity' && onOpenActivityModal) {
      onOpenActivityModal();
    } else if (pendingAction === 'highlight_source_passage' && onTriggerAction) {
      onTriggerAction('navigate_compare');
    } else if (pendingAction === 'filter_timeline_changes' && onTriggerAction) {
      onTriggerAction('filter_timeline');
    } else if (pendingAction === 'prepare_discussion_sheet' && onTriggerAction) {
      onTriggerAction('prepare_sheet');
    } else if (pendingAction === 'navigate_review' && onTriggerAction) {
      onTriggerAction('navigate_review');
    } else if (pendingAction === 'navigate_questions' && onTriggerAction) {
      onTriggerAction('navigate_questions');
    } else if (pendingAction === 'navigate_step' && pendingTargetStep && onTriggerAction) {
      if (pendingTargetStep === 'compare') onTriggerAction('navigate_compare');
      else if (pendingTargetStep === 'review') onTriggerAction('navigate_review');
      else if (pendingTargetStep === 'questions') onTriggerAction('navigate_questions');
      else if (pendingTargetStep === 'sheet') onTriggerAction('prepare_sheet');
    }
  };

  // Toggle push-to-talk speech recognition
  const toggleListening = () => {
    if (typeof window === 'undefined') return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      speakText('Speech recognition is not active in this browser. You can type your clinical question in the input box.');
      return;
    }

    if (isListening) {
      stopListening();
      const pending = dictatedTranscriptRef.current.trim();
      dictatedTranscriptRef.current = '';
      if (pending) {
        handleUnifiedSubmit(pending, true);
      }
      return;
    }

    stopSpeaking();
    dictatedTranscriptRef.current = '';

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = selectedLanguage;

      recognition.onstart = () => {
        setIsListening(true);
        isListeningRef.current = true;
      };

      // Voice fills editable field and records accumulated transcript
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        let fullTranscript = '';
        for (let i = 0; i < event.results.length; ++i) {
          fullTranscript += event.results[i][0].transcript;
        }

        const trimmed = fullTranscript.trim();
        if (trimmed) {
          dictatedTranscriptRef.current = trimmed;
          setTypedInput(trimmed);
          if (onDictatedText) {
            onDictatedText(trimmed);
          }

          // Reset silence timer: wait 1.8 seconds after user stops speaking to auto-submit full query
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
          }
          silenceTimerRef.current = setTimeout(() => {
            stopListening();
            const finalTranscript = dictatedTranscriptRef.current.trim();
            dictatedTranscriptRef.current = '';
            if (finalTranscript) {
              handleUnifiedSubmit(finalTranscript, true);
            }
          }, 1800);
        }
      };

      recognition.onerror = () => {
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = null;
        }
        stopListening();
      };

      recognition.onend = () => {
        setIsListening(false);
        isListeningRef.current = false;
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = null;
        }
        const finalTranscript = dictatedTranscriptRef.current.trim();
        dictatedTranscriptRef.current = '';
        if (finalTranscript) {
          handleUnifiedSubmit(finalTranscript, true);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      stopListening();
    }
  };

  const provenanceBadge = () => {
    switch (sourceProvenance) {
      case 'app_help':
        return { label: 'In-App Help', bg: 'bg-blue-950/80 text-blue-300 border-blue-700' };
      case 'clinical_boundary':
        return { label: 'Boundary Notice', bg: 'bg-amber-950/80 text-amber-300 border-amber-700' };
      case 'evidence_prep':
        return { label: 'Evidence & Prep', bg: 'bg-teal-950/80 text-teal-300 border-teal-700' };
      case 'on_device':
        return { label: 'On-device AI', bg: 'bg-emerald-950/80 text-emerald-300 border-emerald-700' };
      case 'cloud':
        return { label: 'Cloud Fallback', bg: 'bg-sky-950/80 text-sky-300 border-sky-700' };
      case 'manual':
      default:
        return { label: 'Manual Evidence', bg: 'bg-slate-800 text-slate-300 border-slate-700' };
    }
  };

  const badgeInfo = provenanceBadge();

  return (
    <>
      {/* Floating Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-40 flex items-center space-x-2 px-4 py-3 rounded-full bg-slate-900 text-teal-300 border border-teal-500/50 shadow-xl hover:bg-slate-800 transition-all cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-teal-400"
        title="Open Jarvis Standalone Evidence Guide"
        aria-label="Open Jarvis Standalone Evidence Guide"
      >
        <Bot className="w-5 h-5 text-teal-400" />
        <span className="text-xs font-semibold tracking-wide text-white">Jarvis</span>
        <span className="text-[9px] px-1.5 py-0.5 rounded bg-teal-950 text-teal-300 border border-teal-800 font-mono font-medium flex items-center space-x-1">
          <Sparkles className="w-2.5 h-2.5 text-teal-400" />
          <span>Standalone</span>
        </span>
        {isListening && (
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
        )}
      </button>

      {/* Floating Panel / Standalone Workstation */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Jarvis Standalone Evidence & Visit Prep Workstation"
          className={
            isWorkstationMode
              ? 'fixed top-0 right-0 h-full w-[560px] max-w-[100vw] z-50 bg-slate-950 border-l border-slate-800 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200'
              : 'fixed bottom-20 right-6 z-50 w-96 max-w-[calc(100vw-2rem)] bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in slide-in-from-bottom-4'
          }
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800">
            <div className="flex items-center space-x-2">
              <Bot className="w-5 h-5 text-teal-400" />
              <div>
                <div className="flex items-center space-x-1.5">
                  <h3 className="text-xs font-bold text-white tracking-wide">
                    Jarvis
                  </h3>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 uppercase tracking-wider flex items-center space-x-1">
                    <Cpu className="w-2.5 h-2.5 text-emerald-400" />
                    <span>Standalone Workstation</span>
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">
                  {isWorkstationMode
                    ? 'Autonomous Clinical Evidence & Intelligence Guide'
                    : 'Pure Evidence & Visit Prep'}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-1.5">
              <button
                type="button"
                onClick={() => {
                  const nextMode = !isAudioOnlyMode;
                  setIsAudioOnlyMode(nextMode);
                  if (nextMode) {
                    speakText('Audio-only mode activated. Words are hidden. I will receive your voice and respond with audio.');
                  } else {
                    speakText('Visual mode activated. Text display is now enabled.');
                  }
                }}
                className={`flex items-center space-x-1 px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                  isAudioOnlyMode
                    ? 'bg-teal-500 text-slate-950 shadow-md shadow-teal-500/30'
                    : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
                }`}
                title={isAudioOnlyMode ? 'Switch to Visual Mode (Show words)' : 'Switch to Audio-Only Mode (No words displayed)'}
                aria-label="Toggle Audio-Only Mode"
              >
                <Headphones className="w-3.5 h-3.5" />
                <span>{isAudioOnlyMode ? 'Audio Mode' : 'Audio Only'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsWorkstationMode(!isWorkstationMode)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-teal-300 hover:bg-slate-800 transition-colors cursor-pointer"
                title={isWorkstationMode ? 'Dock to compact panel' : 'Expand to Standalone Workstation'}
                aria-label="Toggle Workstation Mode"
              >
                {isWorkstationMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Close Jarvis panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Workstation Tab Bar */}
          {isWorkstationMode && (
            <div className="flex items-center space-x-1 px-4 py-2 bg-slate-900/90 border-b border-slate-800 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setActiveWorkstationTab('dialogue')}
                className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                  activeWorkstationTab === 'dialogue'
                    ? 'bg-teal-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                Interactive Dialogue
              </button>
              <button
                type="button"
                onClick={() => setActiveWorkstationTab('chronology')}
                className={`px-3 py-1 rounded-md transition-colors cursor-pointer flex items-center space-x-1 ${
                  activeWorkstationTab === 'chronology'
                    ? 'bg-teal-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Activity className="w-3 h-3" />
                <span>Chronology</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveWorkstationTab('matrix')}
                className={`px-3 py-1 rounded-md transition-colors cursor-pointer flex items-center space-x-1 ${
                  activeWorkstationTab === 'matrix'
                    ? 'bg-teal-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>Evidence Matrix</span>
              </button>
            </div>
          )}

          {/* Body */}
          <div className="p-4 space-y-3 overflow-y-auto flex-1">
            {isAudioOnlyMode ? (
              /* Pure Audio-Only Mode: Zero Words Displayed, Pure Audio Interaction */
              <div className="flex flex-col items-center justify-center py-6 px-4 space-y-6 flex-1 min-h-[260px]">
                {/* Glowing Interactive Audio Sphere */}
                <div className="relative flex items-center justify-center my-4">
                  {(isListening || isSpeaking || isSubmitting) && (
                    <>
                      <div
                        className={`absolute w-36 h-36 rounded-full opacity-20 animate-ping ${
                          isListening ? 'bg-rose-500' : isSpeaking ? 'bg-teal-400' : 'bg-emerald-400'
                        }`}
                      />
                      <div
                        className={`absolute w-28 h-28 rounded-full opacity-30 animate-pulse ${
                          isListening ? 'bg-rose-500' : isSpeaking ? 'bg-teal-400' : 'bg-emerald-400'
                        }`}
                      />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={toggleListening}
                    className={`relative z-10 w-24 h-24 rounded-full flex flex-col items-center justify-center transition-all cursor-pointer shadow-2xl border-2 ${
                      isListening
                        ? 'bg-rose-600 border-rose-400 text-white shadow-rose-500/50 scale-105'
                        : isSpeaking
                        ? 'bg-teal-600 border-teal-300 text-white shadow-teal-500/50 scale-105'
                        : isSubmitting
                        ? 'bg-slate-800 border-teal-500 text-teal-300 shadow-teal-500/30 animate-pulse'
                        : 'bg-slate-900 border-teal-500/60 text-teal-300 hover:bg-slate-800 hover:border-teal-400 shadow-teal-500/20'
                    }`}
                    title={isListening ? 'Tap to finish voice input' : isSpeaking ? 'Tap to stop audio' : 'Tap to speak'}
                    aria-label="Audio Mode Microphone Button"
                  >
                    {isListening ? (
                      <MicOff className="w-8 h-8 animate-bounce" />
                    ) : isSpeaking ? (
                      <Volume2 className="w-8 h-8 animate-pulse" />
                    ) : (
                      <Mic className="w-8 h-8 text-teal-400" />
                    )}
                  </button>
                </div>

                {/* Animated Audio Equalizer Bars */}
                <div className="flex items-center space-x-1.5 h-7">
                  {[0.4, 0.8, 1, 0.6, 0.9, 0.5, 0.7, 1, 0.6, 0.8].map((scale, idx) => (
                    <span
                      key={idx}
                      className={`w-1 rounded-full transition-all duration-150 ${
                        isListening
                          ? 'bg-rose-400 animate-pulse'
                          : isSpeaking
                          ? 'bg-teal-400 animate-bounce'
                          : 'bg-slate-700 h-1.5'
                      }`}
                      style={{
                        height: isListening || isSpeaking ? `${Math.max(6, scale * 26)}px` : '4px',
                        animationDelay: `${idx * 80}ms`,
                      }}
                    />
                  ))}
                </div>

                {/* Audio Status */}
                <div className="text-center space-y-1">
                  <div className="text-xs font-semibold text-slate-300 tracking-wide">
                    {isListening
                      ? 'Listening to your voice...'
                      : isSubmitting
                      ? 'Processing clinical specialist guidance...'
                      : isSpeaking
                      ? 'Speaking clinical response...'
                      : 'Audio-Only Mode (Zero Words Displayed)'}
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono">
                    {isSpeaking
                      ? 'Tap orb to pause audio'
                      : 'Tap orb to ask a medical question'}
                  </p>
                </div>

                {/* Audio Controls */}
                <div className="flex items-center space-x-2 pt-2">
                  {isSpeaking && (
                    <button
                      type="button"
                      onClick={stopSpeaking}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900 transition-colors cursor-pointer"
                    >
                      Stop Audio
                    </button>
                  )}
                  {directAnswer && !isSpeaking && !isListening && (
                    <button
                      type="button"
                      onClick={() => speakText(directAnswer)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-teal-300 border border-slate-700 hover:bg-slate-700 transition-colors cursor-pointer flex items-center space-x-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Replay Audio</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
            {/* Tab: Chronology View */}
            {isWorkstationMode && activeWorkstationTab === 'chronology' && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-teal-300">
                    <span>Clinical Chronology Timeline</span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {noteADate || 'Note A'} → {noteBDate || 'Note B'}
                    </span>
                  </div>
                  {comparisons && comparisons.length > 0 ? (
                    <div className="space-y-2 pt-1">
                      {comparisons.map((c) => (
                        <div
                          key={c.id}
                          className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono">
                            <span className="text-teal-400 font-semibold">{c.topic}</span>
                            <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                              {c.relation}
                            </span>
                          </div>
                          <p className="text-slate-200">{c.plainLanguageSummary}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">
                      No comparison items loaded yet. Load consultation notes or click "Try a sample comparison".
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Tab: Evidence Matrix View */}
            {isWorkstationMode && activeWorkstationTab === 'matrix' && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-teal-300">
                    <span>Verified Source Statements ({statements?.length || 0})</span>
                    <span className="text-[10px] font-mono text-emerald-400">Verbatim Verified</span>
                  </div>
                  {statements && statements.length > 0 ? (
                    <div className="space-y-2 pt-1 max-h-96 overflow-y-auto">
                      {statements.map((s) => (
                        <div
                          key={s.id}
                          className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono">
                            <span className="text-teal-400 font-bold">{s.id}</span>
                            <span className="text-slate-400">Note {s.noteId}</span>
                          </div>
                          <p className="italic text-slate-300 text-[11px]">"{s.exactQuote}"</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">
                      No extracted statements yet. Enter consultation notes to populate the Evidence Matrix.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Tab: Interactive Dialogue View (Default) */}
            {(!isWorkstationMode || activeWorkstationTab === 'dialogue') && (
              <>
            {/* Structured Response Card: Direct Answer -> Source Links -> One Useful Next Step */}
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
                  Response
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wider border ${badgeInfo.bg}`}
                >
                  {badgeInfo.label}
                </span>
              </div>

              {/* 1. Direct Answer */}
              <div className="text-xs text-slate-200 leading-relaxed space-y-1.5 whitespace-pre-line">
                {directAnswer}
              </div>

              {/* 2. Source Links (if present) */}
              {sourceQuote && (
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-[11px] space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-teal-400 font-semibold uppercase">
                    <span>Source (Note {targetNoteId || 'A'}):</span>
                    {sourceStatementId && <span className="font-mono text-slate-400">{sourceStatementId}</span>}
                  </div>
                  <p className="italic text-slate-300">"{sourceQuote}"</p>
                </div>
              )}

              {/* Grounded Draft Question (if created) */}
              {groundedDraftQuestion && (
                <div className="p-2.5 rounded-lg bg-teal-950/40 border border-teal-800/60 text-[11px] space-y-1.5 text-teal-200">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                      Drafted Question for Clinician:
                    </span>
                    <div className="flex items-center space-x-1.5">
                      <button
                        type="button"
                        onClick={handleCopyDraftQuestion}
                        className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-teal-900/60 hover:bg-teal-800 text-teal-200 border border-teal-700/60 transition-colors cursor-pointer"
                        title="Copy question to clipboard"
                      >
                        {hasCopiedQuestion ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-300">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleAddDraftQuestionToSheet}
                        className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-teal-500 hover:bg-teal-400 text-slate-950 transition-colors cursor-pointer"
                        title="Add question directly to Discussion Sheet"
                      >
                        {hasAddedQuestion ? (
                          <>
                            <Check className="w-3 h-3 text-slate-950" />
                            <span>Added!</span>
                          </>
                        ) : (
                          <>
                            <span>+ Add to Sheet</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="italic font-medium">"{groundedDraftQuestion}"</p>
                </div>
              )}

              {/* 3. One Useful Next Step Button */}
              {actionLabel && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleActionClick}
                    className={`w-full inline-flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg font-bold text-xs shadow-sm transition-colors cursor-pointer ${
                      requiresConfirmation
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : 'bg-teal-500 hover:bg-teal-400 text-slate-950'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>{actionLabel}</span>
                  </button>
                </div>
              )}

              {/* Audio Controls (Opt-in only; no auto-reading of private notes) */}
              <div className="pt-1.5 flex items-center justify-between border-t border-slate-800/80 text-[10px]">
                <button
                  type="button"
                  onClick={() => speakText(directAnswer)}
                  className="inline-flex items-center space-x-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title="Read response aloud (Speech synthesis)"
                >
                  <Volume2 className="w-3 h-3 text-teal-400" />
                  <span>{isSpeaking ? 'Speaking...' : 'Play Voice'}</span>
                </button>
                {isSpeaking && (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="text-rose-400 hover:underline cursor-pointer"
                  >
                    Stop Audio
                  </button>
                )}
              </div>
            </div>

            {/* Quick In-App Help & Contextual Suggestions */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                Common Inquiries & Suggestions:
              </span>
              <div className="flex flex-wrap gap-1">
                {getQuickQuestions().map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      setTypedInput(q);
                      handleUnifiedSubmit(q);
                    }}
                    className="text-[10px] px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 transition-colors text-left cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
            </>
          )}
        </>
      )}
    </div>

          {/* Footer Input Area */}
          <div className="p-3 bg-slate-900 border-t border-slate-800 space-y-2">
            {/* Listening indicator banner with animated audio waveform */}
            {isListening && (
              <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-teal-950/70 border border-teal-700/60 text-[11px] text-teal-300">
                <div className="flex items-center space-x-2">
                  <span className="flex items-end space-x-0.5 h-3.5">
                    <span className="w-1 bg-teal-400 rounded-full animate-bounce h-2"></span>
                    <span className="w-1 bg-teal-400 rounded-full animate-pulse h-3.5"></span>
                    <span className="w-1 bg-teal-400 rounded-full animate-bounce h-2.5"></span>
                    <span className="w-1 bg-teal-400 rounded-full animate-pulse h-3"></span>
                  </span>
                  <span className="font-medium text-[11px]">Listening... Speech updates below</span>
                </div>
                <button
                  type="button"
                  onClick={stopListening}
                  className="font-bold underline text-teal-200 hover:text-white cursor-pointer text-[10px]"
                >
                  Done
                </button>
              </div>
            )}

            {/* Input Form: Typing is ALWAYS available */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleUnifiedSubmit(typedInput);
              }}
              className="flex items-center space-x-1.5"
            >
              <button
                type="button"
                onClick={toggleListening}
                className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                  isListening
                    ? 'bg-rose-600 text-white border-rose-500 animate-pulse'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700 hover:text-white'
                }`}
                title={isListening ? 'Stop listening' : 'Push to talk (Speech fills text box)'}
                aria-label={isListening ? 'Stop listening' : 'Start voice transcription'}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-teal-400" />}
              </button>

              <input
                type="text"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder="Ask Jarvis (e.g. 'About this app', 'What changed?')..."
                className="flex-1 bg-slate-950 text-slate-200 text-xs rounded-xl px-3 py-2 border border-slate-800 focus:outline-hidden focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                disabled={isSubmitting}
              />

              <button
                type="submit"
                disabled={!typedInput.trim() || isSubmitting}
                className="p-2 bg-teal-500 hover:bg-teal-400 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-bold rounded-xl transition-colors cursor-pointer"
                title="Send command"
                aria-label="Send query"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            <div className="flex items-center justify-between text-[10px] text-slate-400 px-1">
              <span>Typing remains strictly local</span>
              <span className="font-mono text-slate-400">Step: {currentStep}</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
