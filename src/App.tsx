import React, { useState, useEffect, useCallback } from 'react';
import { Header, ActiveModule } from './components/Header';
import { WelcomeScreen } from './components/WelcomeScreen';
import { AddNotesScreen } from './components/AddNotesScreen';
import { ReviewEvidenceScreen } from './components/ReviewEvidenceScreen';
import { ComparisonScreen } from './components/ComparisonScreen';
import { ClinicianQuestionsScreen } from './components/ClinicianQuestionsScreen';
import { DiscussionSheetScreen } from './components/DiscussionSheetScreen';
import { CloudConsentModal } from './components/CloudConsentModal';
import { SavedDemosModal } from './components/SavedDemosModal';
import { AuthModal } from './components/AuthModal';
import { SessionActivityModal } from './components/SessionActivityModal';
import { RuralDiagnosticsModule } from './components/rural/RuralDiagnosticsModule';
import { EmergencyCoordinationModule } from './components/emergency/EmergencyCoordinationModule';
import { DemoLabModule } from './components/demolab/DemoLabModule';
import { JarvisVoiceCopilot } from './components/voice/JarvisVoiceCopilot';
import { SessionType, isBundledSyntheticFixture } from './ai/routingGateway';
import { clearSessionActivities } from './ai/activityTracker';

import {
  Statement,
  Comparison,
  ReviewStatus,
  InferenceSource,
  SharedReadinessState,
} from './ai/schemas';
import {
  ExecutionMode,
  initializeDeviceModel,
  getLocalAIStatus,
} from './ai/modelFactory';
import {
  ConsentState,
  CloudOperation,
  createInitialConsent,
  grantOperationConsent,
  revokeOperationConsent,
  isOperationConsentValid,
  hasAnyCloudConsent,
} from './privacy/consent';
import { initRemoteConfig, RemoteConfigValues, DEFAULT_CONFIG } from './firebase/remoteConfig';
import { AllowedFixtureId } from './firebase/firestore';
import { extractStatementsFromNote, extractManualStatements } from './ai/extract';
import { compareReviewedStatements, createMockComparisons } from './ai/compare';
import { validateAndFilterComparisons } from './ai/validateEvidence';
import {
  SYNTHETIC_NOTE_A,
  SYNTHETIC_NOTE_B,
} from './data/syntheticExamples';

type Step = 'welcome' | 'input' | 'review' | 'compare' | 'questions' | 'sheet';

export const App: React.FC = () => {
  // Active product module: 'opinion_compare' | 'rural_diagnostics' | 'emergency_coordination'
  const [activeModule, setActiveModule] = useState<ActiveModule>('opinion_compare');

  // Step navigation (Opinion Compare)
  const [currentStep, setCurrentStep] = useState<Step>('welcome');

  // Input notes and dates
  const [noteA, setNoteA] = useState('');
  const [dateA, setDateA] = useState('');
  const [noteB, setNoteB] = useState('');
  const [dateB, setDateB] = useState('');
  const [sameIssueConfirmed, setSameIssueConfirmed] = useState(false);

  // Evidence and comparison state
  const [statements, setStatements] = useState<Statement[]>([]);
  const [comparisons, setComparisons] = useState<Comparison[]>([]);
  const [selectedQuestions, setSelectedQuestions] = useState<
    { topic: string; question: string; statementIds: string[] }[]
  >([]);

  // Honest per-step inference provenance tracking
  const [extractionSourceA, setExtractionSourceA] = useState<InferenceSource>('on_device');
  const [extractionSourceB, setExtractionSourceB] = useState<InferenceSource>('on_device');
  const [comparisonSource, setComparisonSource] = useState<InferenceSource>('on_device');
  const [extractionWarnings, setExtractionWarnings] = useState<string[]>([]);
  const [comparisonWarnings, setComparisonWarnings] = useState<string[]>([]);

  // Execution mode & Local AI status (Strict default: ONLY_ON_DEVICE)
  const [executionMode, setExecutionMode] = useState<ExecutionMode>('ONLY_ON_DEVICE');
  const [sessionType, setSessionType] = useState<SessionType>('private_workspace');
  const [localStatus, setLocalStatus] = useState<SharedReadinessState>('not_checked');
  const [localProgress, setLocalProgress] = useState<number | null>(null);
  const [localErrorMessage, setLocalErrorMessage] = useState('');

  // Remote Config state
  const [remoteConfig, setRemoteConfig] = useState<RemoteConfigValues>(DEFAULT_CONFIG);

  // Consent & Privacy state (operation-bound)
  const [consentState, setConsentState] = useState<ConsentState>(createInitialConsent());
  const [isConsentModalOpen, setIsConsentModalOpen] = useState(false);
  const [consentModalOperation, setConsentModalOperation] = useState<CloudOperation>('extract_note_a');
  const [consentModalOutboundText, setConsentModalOutboundText] = useState('');
  const [isConsentModalOperationApproved, setIsConsentModalOperationApproved] = useState(false);

  // Saved Demos modal state
  const [isSavedDemosModalOpen, setIsSavedDemosModalOpen] = useState(false);

  // Authentication modal state
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Session Activity log modal state
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);

  // UI state
  const [isExtracting, setIsExtracting] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);

  // Initial check on mount: check local AI status and fetch Remote Config
  useEffect(() => {
    const s = getLocalAIStatus();
    setLocalStatus(s.status);
    setLocalProgress(s.progress);
    setLocalErrorMessage(s.errorMessage);

    initRemoteConfig().then((cfg) => {
      setRemoteConfig(cfg);
    });
  }, []);

  // Handle Note A change: Invalidate consent for Note A extraction and comparisons
  const handleNoteAChange = useCallback((newVal: string) => {
    setNoteA(newVal);
    // If the user modifies Note A in judge demo, disqualify from cloud fallback
    if (!isBundledSyntheticFixture(newVal, 'A')) {
      setSessionType('private_workspace');
      setExecutionMode('ONLY_ON_DEVICE');
    }
    setConsentState((prev) => {
      const copy = { ...prev.approvedMap };
      for (const k of Object.keys(copy)) {
        if (copy[k].operation === 'extract_note_a' || copy[k].operation === 'compare_statements') {
          delete copy[k];
        }
      }
      return { approvedMap: copy };
    });
  }, []);

  // Handle Note B change: Invalidate consent for Note B extraction and comparisons
  const handleNoteBChange = useCallback((newVal: string) => {
    setNoteB(newVal);
    // If the user modifies Note B in judge demo, disqualify from cloud fallback
    if (!isBundledSyntheticFixture(newVal, 'B')) {
      setSessionType('private_workspace');
      setExecutionMode('ONLY_ON_DEVICE');
    }
    setConsentState((prev) => {
      const copy = { ...prev.approvedMap };
      for (const k of Object.keys(copy)) {
        if (copy[k].operation === 'extract_note_b' || copy[k].operation === 'compare_statements') {
          delete copy[k];
        }
      }
      return { approvedMap: copy };
    });
  }, []);

  // Single-flight Prepare Local AI
  const handlePrepareLocalAI = async () => {
    setLocalStatus('checking');
    const res = await initializeDeviceModel((percent) => setLocalProgress(percent));
    setLocalStatus(res.status);
    setLocalErrorMessage(res.message);
  };

  // Open consent modal for a specific operation
  const openConsentModalFor = async (op: CloudOperation, text: string) => {
    setConsentModalOperation(op);
    setConsentModalOutboundText(text);
    const isApproved = await isOperationConsentValid(consentState, op, text);
    setIsConsentModalOperationApproved(isApproved);
    setIsConsentModalOpen(true);
  };

  // Grant operation-bound consent
  const handleGrantConsentForOperation = async (op: CloudOperation, text: string) => {
    const { nextState } = await grantOperationConsent(consentState, op, text);
    setConsentState(nextState);
    setExecutionMode('PREFER_ON_DEVICE');
  };

  // Revoke operation-bound consent
  const handleRevokeConsentForOperation = async (op: CloudOperation) => {
    const nextState = await revokeOperationConsent(consentState, op);
    setConsentState(nextState);
    if (!hasAnyCloudConsent(nextState)) {
      setExecutionMode('ONLY_ON_DEVICE');
    }
  };

  // Load synthetic example
  const handleLoadSyntheticExample = (fixtureId: AllowedFixtureId = 'cardiology-demo-v1') => {
    if (fixtureId) {
      setNoteA(SYNTHETIC_NOTE_A);
      setDateA('2026-10-12');
      setNoteB(SYNTHETIC_NOTE_B);
      setDateB('2026-11-04');
    }
    setSameIssueConfirmed(true);
    setGeneralError(null);
    setSessionType('judge_demo');
    setExecutionMode('PREFER_ON_DEVICE');
    setActiveModule('opinion_compare');
    setCurrentStep('input');
  };

  // Run live hybrid demo action: Calls Firebase AI Logic with PREFER_ON_DEVICE on the bundled cardiology fixture
  const handleRunLiveHybridDemo = async () => {
    setSessionType('judge_demo');
    setNoteA(SYNTHETIC_NOTE_A);
    setDateA('2026-10-12');
    setNoteB(SYNTHETIC_NOTE_B);
    setDateB('2026-11-04');
    setSameIssueConfirmed(true);
    setGeneralError(null);
    setExecutionMode('PREFER_ON_DEVICE');
    setActiveModule('opinion_compare');
    setIsExtracting(true);
    setCurrentStep('input');

    try {
      const resA = await extractStatementsFromNote({
        noteId: 'A',
        noteText: SYNTHETIC_NOTE_A,
        otherNoteText: SYNTHETIC_NOTE_B,
        executionMode: 'PREFER_ON_DEVICE',
        consentState: {
          approvedMap: {
            bundled_demo_a: {
              operation: 'extract_note_a',
              payloadHash: 'bundled_synthetic_fixture',
              previewExcerpt: 'bundled_synthetic_fixture',
              grantedAt: Date.now(),
            },
          },
        },
        localInputMaxChars: remoteConfig.local_input_max_chars,
      });

      const resB = await extractStatementsFromNote({
        noteId: 'B',
        noteText: SYNTHETIC_NOTE_B,
        otherNoteText: SYNTHETIC_NOTE_A,
        executionMode: 'PREFER_ON_DEVICE',
        consentState: {
          approvedMap: {
            bundled_demo_b: {
              operation: 'extract_note_b',
              payloadHash: 'bundled_synthetic_fixture',
              previewExcerpt: 'bundled_synthetic_fixture',
              grantedAt: Date.now(),
            },
          },
        },
        localInputMaxChars: remoteConfig.local_input_max_chars,
      });

      setStatements([...resA.statements, ...resB.statements]);
      setExtractionSourceA(resA.inferenceSource);
      setExtractionSourceB(resB.inferenceSource);
      setExtractionWarnings([...(resA.warnings || []), ...(resB.warnings || [])]);
      setCurrentStep('review');
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      setGeneralError(`Live hybrid demo notice: ${errMsg}. Switched to local manual review.`);
      handleContinueManual();
    } finally {
      setIsExtracting(false);
    }
  };

  // 1-Click Instant Precomputed Walkthrough (Precomputed sample — no live AI)
  const handleInstantJudgeWalkthrough = () => {
    setSessionType('precomputed_walkthrough');
    setNoteA(SYNTHETIC_NOTE_A);
    setDateA('2026-10-12');
    setNoteB(SYNTHETIC_NOTE_B);
    setDateB('2026-11-04');
    setSameIssueConfirmed(true);
    setGeneralError(null);

    // Extract manual verified statements with exact quotation mapping
    const manualA = extractManualStatements('A', SYNTHETIC_NOTE_A);
    const manualB = extractManualStatements('B', SYNTHETIC_NOTE_B);
    const combined = [...manualA, ...manualB];
    setStatements(combined);
    setExtractionSourceA('precomputed');
    setExtractionSourceB('precomputed');

    // Generate verified comparisons with explicit difference & relation tags
    const mockComps = createMockComparisons(combined);
    const validated = validateAndFilterComparisons(mockComps, combined);
    setComparisons(validated.comparisons);
    setComparisonSource('precomputed');

    // Pre-select key clinician questions with neutral framing and zero clinician identity mentions
    setSelectedQuestions([
      {
        topic: 'Medication Plan - Beta Blocker',
        question: 'The first note documents starting the medication, and the later note documents a proposed change. Could you clarify which plan I should follow now?',
        statementIds: ['stmt-A-1', 'stmt-B-1'],
      },
      {
        topic: 'Diagnostic Testing Strategy',
        question: 'The first note documents an Exercise Treadmill Stress Echo, while the second note documents Coronary CT Angiography (CCTA). What are the relative advantages and clinical roles of anatomical imaging versus stress testing in my case?',
        statementIds: ['stmt-A-3', 'stmt-B-3'],
      },
    ]);

    setActiveModule('opinion_compare');
    setCurrentStep('compare');
  };

  // Toggle user rejection for a comparison pairing
  const handleToggleRejectComparison = (id: string) => {
    setComparisons((prev) =>
      prev.map((c) => (c.id === id ? { ...c, userRejected: !c.userRejected } : c))
    );
  };

  // Clear all data & active session
  const handleClearData = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    clearSessionActivities();
    setIsExtracting(false);
    setIsComparing(false);
    setNoteA('');
    setDateA('');
    setNoteB('');
    setDateB('');
    setSameIssueConfirmed(false);
    setStatements([]);
    setComparisons([]);
    setSelectedQuestions([]);
    setConsentState(createInitialConsent());
    setExtractionWarnings([]);
    setComparisonWarnings([]);
    setGeneralError(null);
    setSessionType('private_workspace');
    setExecutionMode('ONLY_ON_DEVICE');
    setCurrentStep('welcome');
  };

  // Start blank private workspace
  const handleStartBlank = () => {
    handleClearData();
    setSessionType('private_workspace');
    setExecutionMode('ONLY_ON_DEVICE');
    setActiveModule('opinion_compare');
    setCurrentStep('input');
  };

  // Run extraction
  const handleExtract = async () => {
    setIsExtracting(true);
    setGeneralError(null);
    setExtractionWarnings([]);

    try {
      const resA = await extractStatementsFromNote({
        noteId: 'A',
        noteText: noteA,
        otherNoteText: noteB,
        executionMode,
        consentState,
        localInputMaxChars: remoteConfig.local_input_max_chars,
      });

      const resB = await extractStatementsFromNote({
        noteId: 'B',
        noteText: noteB,
        otherNoteText: noteA,
        executionMode,
        consentState,
        localInputMaxChars: remoteConfig.local_input_max_chars,
      });

      const combined = [...resA.statements, ...resB.statements];
      const combinedWarnings = [
        ...(resA.warnings || []),
        ...(resB.warnings || []),
      ];

      setStatements(combined);
      setExtractionSourceA(resA.inferenceSource);
      setExtractionSourceB(resB.inferenceSource);
      setExtractionWarnings(combinedWarnings);
      setCurrentStep('review');
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      setGeneralError(errMsg);
    } finally {
      setIsExtracting(false);
    }
  };

  // Switch to Dev Mock Mode and Extract immediately (dev only)
  const handleSelectDevMockAndExtract = async () => {
    setExecutionMode('SIMULATED_DEV_MOCK');
    setGeneralError(null);
    setIsExtracting(true);
    try {
      const resA = await extractStatementsFromNote({
        noteId: 'A',
        noteText: noteA,
        otherNoteText: noteB,
        executionMode: 'SIMULATED_DEV_MOCK',
        consentState,
        localInputMaxChars: remoteConfig.local_input_max_chars,
      });

      const resB = await extractStatementsFromNote({
        noteId: 'B',
        noteText: noteB,
        otherNoteText: noteA,
        executionMode: 'SIMULATED_DEV_MOCK',
        consentState,
        localInputMaxChars: remoteConfig.local_input_max_chars,
      });

      setStatements([...resA.statements, ...resB.statements]);
      setExtractionSourceA('simulated_dev_mock');
      setExtractionSourceB('simulated_dev_mock');
      setExtractionWarnings([...(resA.warnings || []), ...(resB.warnings || [])]);
      setCurrentStep('review');
    } catch (err) {
      setGeneralError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsExtracting(false);
    }
  };

  // Continue with Manual Review extraction (no model calls)
  const handleContinueManual = () => {
    setGeneralError(null);
    const stmtsA = extractManualStatements('A', noteA);
    const stmtsB = extractManualStatements('B', noteB);
    setStatements([...stmtsA, ...stmtsB]);
    setExtractionSourceA('simulated_dev_mock');
    setExtractionSourceB('simulated_dev_mock');
    setExtractionWarnings([
      'Extracted statements in manual mode without AI inference. Please review and confirm statements before comparison.',
    ]);
    setCurrentStep('review');
  };

  // Statement review updates
  const handleUpdateStatementStatus = (id: string, status: ReviewStatus) => {
    setStatements((prev) =>
      prev.map((s) => (s.id === id ? { ...s, reviewStatus: status } : s))
    );
    setConsentState((prev) => {
      const copy = { ...prev.approvedMap };
      for (const k of Object.keys(copy)) {
        if (copy[k].operation === 'compare_statements') {
          delete copy[k];
        }
      }
      return { approvedMap: copy };
    });
  };

  const handleUpdatePatientCorrection = (id: string, correction: string) => {
    setStatements((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, patientCorrection: correction } : s
      )
    );
    setConsentState((prev) => {
      const copy = { ...prev.approvedMap };
      for (const k of Object.keys(copy)) {
        if (copy[k].operation === 'compare_statements') {
          delete copy[k];
        }
      }
      return { approvedMap: copy };
    });
  };

  const handleConfirmAllPending = () => {
    setStatements((prev) =>
      prev.map((s) =>
        s.reviewStatus === 'pending' ? { ...s, reviewStatus: 'confirmed' } : s
      )
    );
  };

  // Run comparison
  const handleProceedToCompare = async () => {
    setIsComparing(true);
    setGeneralError(null);
    setComparisonWarnings([]);

    const confirmed = statements.filter((s) => s.reviewStatus === 'confirmed');

    try {
      const res = await compareReviewedStatements({
        confirmedStatements: confirmed,
        noteA,
        noteB,
        executionMode,
        consentState,
        localInputMaxChars: remoteConfig.local_input_max_chars,
      });

      setComparisons(res.comparisons);
      setComparisonSource(res.inferenceSource);
      setComparisonWarnings(res.warnings || []);
      setCurrentStep('compare');
    } catch (err) {
      setGeneralError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsComparing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      <Header
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        currentStep={currentStep}
        localStatus={localStatus}
        localProgress={localProgress}
        onPrepareLocalAI={handlePrepareLocalAI}
        executionMode={executionMode}
        onSelectExecutionMode={setExecutionMode}
        onClearData={handleClearData}
        cloudConsentGranted={hasAnyCloudConsent(consentState)}
        onOpenCloudConsentModal={() => openConsentModalFor('extract_note_a', noteA)}
        onOpenSavedDemosModal={() => setIsSavedDemosModalOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenActivityModal={() => setIsActivityModalOpen(true)}
        opinionCompareEnabled={remoteConfig.opinion_compare_enabled}
        ruralDiagnosticsEnabled={remoteConfig.rural_diagnostics_enabled}
        emergencySimulationEnabled={remoteConfig.emergency_simulation_enabled}
      />

      <main className="flex-1">
        {/* MODULE 1: OPINION COMPARE */}
        {activeModule === 'opinion_compare' && (
          <>
            {currentStep === 'welcome' && (
              <WelcomeScreen
                onStartBlank={handleStartBlank}
                onLoadSyntheticExample={() => handleLoadSyntheticExample('cardiology-demo-v1')}
                onInstantWalkthrough={handleInstantJudgeWalkthrough}
                onRunLiveHybridDemo={handleRunLiveHybridDemo}
                localStatus={localStatus}
                localProgress={localProgress}
                onPrepareLocalAI={handlePrepareLocalAI}
                localErrorMessage={localErrorMessage}
              />
            )}

            {currentStep === 'input' && (
              <AddNotesScreen
                noteA={noteA}
                onChangeNoteA={handleNoteAChange}
                dateA={dateA}
                onChangeDateA={setDateA}
                noteB={noteB}
                onChangeNoteB={handleNoteBChange}
                dateB={dateB}
                onChangeDateB={setDateB}
                sameIssueConfirmed={sameIssueConfirmed}
                onToggleSameIssue={setSameIssueConfirmed}
                onClearNotes={() => {
                  setNoteA('');
                  setNoteB('');
                  setDateA('');
                  setDateB('');
                  setSameIssueConfirmed(false);
                }}
                onLoadSyntheticExample={() => handleLoadSyntheticExample('cardiology-demo-v1')}
                onExtract={handleExtract}
                isExtracting={isExtracting}
                error={generalError}
                onSelectDevMockAndExtract={handleSelectDevMockAndExtract}
                onContinueManual={handleContinueManual}
                onOpenCloudConsentModal={() => openConsentModalFor('extract_note_a', noteA)}
                onRetryLocal={handlePrepareLocalAI}
                executionMode={executionMode}
                onSelectExecutionMode={setExecutionMode}
                cloudConsentGranted={hasAnyCloudConsent(consentState)}
                maxNoteChars={remoteConfig.max_note_chars}
                localInputMaxChars={remoteConfig.local_input_max_chars}
                cloudFallbackEnabled={remoteConfig.cloud_fallback_enabled}
                syntheticWorkspaceEnabled={remoteConfig.synthetic_workspace_enabled}
              />
            )}

            {currentStep === 'review' && (
              <ReviewEvidenceScreen
                statements={statements}
                onUpdateStatementStatus={handleUpdateStatementStatus}
                onUpdatePatientCorrection={handleUpdatePatientCorrection}
                onConfirmAll={handleConfirmAllPending}
                onProceedToCompare={handleProceedToCompare}
                onBackToInput={() => setCurrentStep('input')}
                isComparing={isComparing}
                inferenceSource={extractionSourceA}
                warnings={extractionWarnings}
              />
            )}

            {currentStep === 'compare' && (
              <ComparisonScreen
                comparisons={comparisons}
                statements={statements}
                dateA={dateA}
                dateB={dateB}
                onProceedToQuestions={() => setCurrentStep('questions')}
                onBackToReview={() => setCurrentStep('review')}
                onToggleRejectComparison={handleToggleRejectComparison}
                inferenceSource={comparisonSource}
                extractionSourceA={extractionSourceA}
                extractionSourceB={extractionSourceB}
                warnings={comparisonWarnings}
              />
            )}

            {currentStep === 'questions' && (
              <ClinicianQuestionsScreen
                comparisons={comparisons}
                statements={statements}
                onProceedToSheet={(qs) => {
                  setSelectedQuestions(qs);
                  setCurrentStep('sheet');
                }}
                onBackToCompare={() => setCurrentStep('compare')}
              />
            )}

            {currentStep === 'sheet' && (
              <DiscussionSheetScreen
                comparisons={comparisons}
                statements={statements}
                questions={selectedQuestions}
                dateA={dateA}
                dateB={dateB}
                extractionSourceA={extractionSourceA}
                extractionSourceB={extractionSourceB}
                comparisonSource={comparisonSource}
                onBackToQuestions={() => setCurrentStep('questions')}
                onClearData={handleClearData}
              />
            )}
          </>
        )}

        {/* MODULE 2: DEMO LAB (RESEARCH & SIMULATION SANDBOX) */}
        {activeModule === 'demo_lab' && (
          <DemoLabModule
            onBackToMain={() => setActiveModule('opinion_compare')}
            onLoadSyntheticFixture={handleLoadSyntheticExample}
            onInstantWalkthrough={handleInstantJudgeWalkthrough}
          />
        )}

        {/* MODULE 2B: DIRECT RURAL DIAGNOSTICS */}
        {activeModule === 'rural_diagnostics' && (
          <RuralDiagnosticsModule onBackToMain={() => setActiveModule('opinion_compare')} />
        )}

        {/* MODULE 3: DIRECT EMERGENCY COORDINATION (SIMULATION ONLY) */}
        {activeModule === 'emergency_coordination' && (
          <EmergencyCoordinationModule onBackToMain={() => setActiveModule('opinion_compare')} />
        )}
      </main>

      {/* Cloud Consent Modal */}
      <CloudConsentModal
        isOpen={isConsentModalOpen}
        onClose={() => setIsConsentModalOpen(false)}
        operation={consentModalOperation}
        outboundText={consentModalOutboundText}
        isCurrentOperationApproved={isConsentModalOperationApproved}
        onGrantConsent={handleGrantConsentForOperation}
        onRevokeConsent={handleRevokeConsentForOperation}
        onContinueManual={handleContinueManual}
        onRetryLocal={handlePrepareLocalAI}
      />

      {/* Saved Demos Workspace Modal */}
      <SavedDemosModal
        isOpen={isSavedDemosModalOpen}
        onClose={() => setIsSavedDemosModalOpen(false)}
        onLoadFixture={handleLoadSyntheticExample}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />

      {/* Firebase Email/Password Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />

      {/* Session Activity Route & Audit Modal */}
      <SessionActivityModal
        isOpen={isActivityModalOpen}
        onClose={() => setIsActivityModalOpen(false)}
      />

      {/* Floating Note Guide / Jarvis Voice Copilot */}
      <JarvisVoiceCopilot
        mode={activeModule === 'opinion_compare' ? 'note_guide' : 'demo_lab'}
        currentStep={currentStep}
        sessionType={sessionType}
        statements={statements}
        comparisons={comparisons}
        selectedQuestions={selectedQuestions}
        noteADate={dateA}
        noteBDate={dateB}
        hasNotesLoaded={!!(noteA.trim() && noteB.trim())}
        onClearData={handleClearData}
        onOpenActivityModal={() => setIsActivityModalOpen(true)}
        onAddQuestion={(questionText, statementIds) => {
          setSelectedQuestions((prev) => [
            ...prev,
            {
              topic: 'Jarvis Grounded Question',
              question: questionText,
              statementIds: statementIds || [],
            },
          ]);
        }}
        onTriggerAction={(action) => {
          if (action === 'load_synthetic') {
            handleLoadSyntheticExample('cardiology-demo-v1');
          } else if (action === 'walkthrough') {
            handleInstantJudgeWalkthrough();
          } else if (action === 'navigate_emergency') {
            setActiveModule('demo_lab');
          } else if (action === 'navigate_rural') {
            setActiveModule('demo_lab');
          } else if (action === 'navigate_review') {
            setActiveModule('opinion_compare');
            setCurrentStep('review');
          } else if (action === 'navigate_compare') {
            setActiveModule('opinion_compare');
            setCurrentStep('compare');
          } else if (action === 'filter_timeline') {
            setActiveModule('opinion_compare');
            setCurrentStep('compare');
          } else if (action === 'prepare_sheet') {
            setActiveModule('opinion_compare');
            setCurrentStep('sheet');
          } else if (action === 'navigate_questions') {
            setActiveModule('opinion_compare');
            setCurrentStep('questions');
          } else if (action === 'print_sheet') {
            window.print();
          } else if (action === 'clear_data') {
            handleClearData();
          }
        }}
        onDictatedText={(dictated) => {
          if (currentStep === 'input') {
            if (!noteA) {
              setNoteA(dictated);
            } else if (!noteB) {
              setNoteB(dictated);
            }
          }
        }}
      />
    </div>
  );
};

export default App;
