import React, { useState, useRef } from 'react';
import {
  Calendar,
  Sparkles,
  RotateCcw,
  ArrowRight,
  ShieldAlert,
  Loader2,
  RefreshCw,
  Edit3,
  Cloud,
  Mic,
  MicOff,
  Globe,
} from 'lucide-react';
import { ExecutionMode } from '../ai/modelFactory';

interface AddNotesScreenProps {
  noteA: string;
  onChangeNoteA: (val: string) => void;
  dateA: string;
  onChangeDateA: (val: string) => void;

  noteB: string;
  onChangeNoteB: (val: string) => void;
  dateB: string;
  onChangeDateB: (val: string) => void;

  sameIssueConfirmed: boolean;
  onToggleSameIssue: (val: boolean) => void;

  onClearNotes: () => void;
  onLoadSyntheticExample: () => void;
  onExtract: () => void;
  isExtracting: boolean;
  error?: string | null;
  onSelectDevMockAndExtract?: () => void;
  onContinueManual?: () => void;
  onOpenCloudConsentModal?: () => void;
  onRetryLocal?: () => void;
  executionMode?: ExecutionMode;
  onSelectExecutionMode?: (mode: ExecutionMode) => void;
  cloudConsentGranted?: boolean;

  // Remote Config parameters
  maxNoteChars?: number;
  localInputMaxChars?: number;
  cloudFallbackEnabled?: boolean;
  syntheticWorkspaceEnabled?: boolean;
}

export const AddNotesScreen: React.FC<AddNotesScreenProps> = ({
  noteA,
  onChangeNoteA,
  dateA,
  onChangeDateA,
  noteB,
  onChangeNoteB,
  dateB,
  onChangeDateB,
  sameIssueConfirmed,
  onToggleSameIssue,
  onClearNotes,
  onLoadSyntheticExample,
  onExtract,
  isExtracting,
  error,
  onSelectDevMockAndExtract,
  onContinueManual,
  onOpenCloudConsentModal,
  onRetryLocal,
  executionMode = 'ONLY_ON_DEVICE',
  onSelectExecutionMode,
  cloudConsentGranted = false,
  maxNoteChars = 12000,
  localInputMaxChars = 4000,
  cloudFallbackEnabled = true,
  syntheticWorkspaceEnabled = true,
}) => {
  // Hide Dev Mock completely in production
  const isDev = !import.meta.env.PROD && Boolean(import.meta.env.DEV);

  // Dictation state (Client-side Web Speech API)
  const [isDictatingA, setIsDictatingA] = useState(false);
  const [isDictatingB, setIsDictatingB] = useState(false);
  const [dictationLang, setDictationLang] = useState<string>('en-IN');
  const [dictationStatus, setDictationStatus] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  const startDictation = (target: 'A' | 'B') => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech Recognition is not supported by your current browser. Please use Google Chrome desktop.');
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.lang = dictationLang;
      recognition.continuous = true;
      recognition.interimResults = true;

      if (target === 'A') {
        setIsDictatingA(true);
        setIsDictatingB(false);
      } else {
        setIsDictatingB(true);
        setIsDictatingA(false);
      }
      setDictationStatus(`Listening (${dictationLang})... Speak clearly.`);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        let finalChunk = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalChunk += event.results[i][0].transcript + ' ';
          }
        }
        if (finalChunk.trim()) {
          if (target === 'A') {
            const current = noteA.trim();
            onChangeNoteA(current ? `${current} ${finalChunk.trim()}` : finalChunk.trim());
          } else {
            const current = noteB.trim();
            onChangeNoteB(current ? `${current} ${finalChunk.trim()}` : finalChunk.trim());
          }
        }
      };

      recognition.onerror = () => {
        setIsDictatingA(false);
        setIsDictatingB(false);
        setDictationStatus(null);
      };

      recognition.onend = () => {
        setIsDictatingA(false);
        setIsDictatingB(false);
        setDictationStatus(null);
      };

      recognition.start();
    } catch {
      setIsDictatingA(false);
      setIsDictatingB(false);
      setDictationStatus(null);
    }
  };

  const stopDictation = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsDictatingA(false);
    setIsDictatingB(false);
    setDictationStatus(null);
  };

  const canExtract =
    noteA.trim().length >= 30 &&
    noteB.trim().length >= 30 &&
    sameIssueConfirmed &&
    !isExtracting;

  // Parse structured diagnostic failure code from error string if present
  const codeMatch = error ? error.match(/^\[([A-Z_]+)\]\s*(.*)$/) : null;
  const diagnosticCode = codeMatch ? codeMatch[1] : null;
  const diagnosticMessage = codeMatch ? codeMatch[2] : error;

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Top Banner & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Step 1: Enter Consultation Notes
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Paste, dictate, or review the two clinical notes. Notes stay strictly in browser memory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Vernacular Voice Dictation Language Selector */}
          <div className="flex items-center space-x-1.5 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 text-xs">
            <Globe className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-[11px] font-medium text-slate-600">Dictate Lang:</span>
            <select
              value={dictationLang}
              onChange={(e) => setDictationLang(e.target.value)}
              className="bg-transparent text-[11px] font-semibold text-slate-800 focus:outline-hidden cursor-pointer"
            >
              <option value="en-IN">English (India)</option>
              <option value="en-US">English (US)</option>
              <option value="hi-IN">Hindi (हिंदी)</option>
              <option value="bn-IN">Bengali (বাংলা)</option>
              <option value="ta-IN">Tamil (தமிழ்)</option>
              <option value="te-IN">Telugu (తెలుగు)</option>
              <option value="mr-IN">Marathi (मराठी)</option>
            </select>
          </div>

          {syntheticWorkspaceEnabled && (
            <button
              type="button"
              onClick={onLoadSyntheticExample}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Load Synthetic Notes</span>
            </button>
          )}
          {(noteA || noteB) && (
            <button
              type="button"
              onClick={onClearNotes}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Notes</span>
            </button>
          )}
        </div>
      </div>

      {/* Dictation Active Banner */}
      {(isDictatingA || isDictatingB) && (
        <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl flex items-center justify-between animate-pulse text-xs text-rose-900">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping inline-block" />
            <span className="font-bold">
              {isDictatingA ? 'Dictating into Note A' : 'Dictating into Note B'} ({dictationLang}):
            </span>
            <span className="text-rose-800 text-[11px]">{dictationStatus}</span>
          </div>
          <button
            type="button"
            onClick={stopDictation}
            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-semibold text-[11px] cursor-pointer"
          >
            Done Dictating
          </button>
        </div>
      )}

      {/* Structured Diagnostic Notice & Recovery Actions */}
      {error && (
        <div className="p-5 rounded-xl bg-amber-50/90 border border-amber-300 shadow-xs space-y-4 text-xs">
          <div className="flex items-start space-x-3">
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center space-x-2">
                <h4 className="font-bold text-amber-950 text-sm">
                  Extraction Notice: Privacy Safeguard Active
                </h4>
                {diagnosticCode && (
                  <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-amber-200 text-amber-900 border border-amber-300">
                    {diagnosticCode}
                  </span>
                )}
              </div>
              <p className="text-amber-900 leading-relaxed">
                {diagnosticMessage}
              </p>
              <p className="text-[11px] text-amber-800 italic">
                * Your pasted consultation notes were preserved intact in browser memory.
              </p>
            </div>
          </div>

          <div className="bg-white/90 p-4 rounded-lg border border-amber-200 space-y-3">
            <p className="font-semibold text-slate-800 text-xs">
              Choose how you would like to proceed:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Option 1: Retry Local Preparation */}
              {onRetryLocal && (
                <button
                  type="button"
                  onClick={onRetryLocal}
                  className="flex flex-col items-start p-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 hover:border-slate-400 text-left transition-colors cursor-pointer"
                >
                  <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 text-indigo-600" />
                    Retry Local AI
                  </span>
                  <span className="text-[11px] text-slate-600 mt-1">
                    Check or prepare on-device Gemini Nano again.
                  </span>
                </button>
              )}

              {/* Option 2: Manual Review Mode */}
              {onContinueManual && (
                <button
                  type="button"
                  onClick={onContinueManual}
                  className="flex flex-col items-start p-3 rounded-lg border border-teal-200 bg-teal-50/50 hover:bg-teal-100/70 hover:border-teal-400 text-left transition-colors cursor-pointer"
                >
                  <span className="font-bold text-teal-900 text-xs flex items-center gap-1.5">
                    <Edit3 className="w-3.5 h-3.5 text-teal-700" />
                    Continue Manually
                  </span>
                  <span className="text-[11px] text-teal-700 mt-1">
                    Extract quotes directly and compare without AI inference.
                  </span>
                </button>
              )}

              {/* Option 3: Review Cloud Fallback */}
              {onOpenCloudConsentModal && cloudFallbackEnabled && (
                <button
                  type="button"
                  onClick={onOpenCloudConsentModal}
                  className="flex flex-col items-start p-3 rounded-lg border border-indigo-200 bg-indigo-50/50 hover:bg-indigo-100/70 hover:border-indigo-400 text-left transition-colors cursor-pointer"
                >
                  <span className="font-bold text-indigo-900 text-xs flex items-center gap-1.5">
                    <Cloud className="w-3.5 h-3.5 text-indigo-600" />
                    Review Cloud Fallback
                  </span>
                  <span className="text-[11px] text-indigo-700 mt-1">
                    Review and approve Firebase Cloud AI for this specific payload.
                  </span>
                </button>
              )}

              {/* Option 4: Dev Mock (dev only, hidden in production) */}
              {isDev && onSelectDevMockAndExtract && (
                <button
                  type="button"
                  onClick={onSelectDevMockAndExtract}
                  className="flex flex-col items-start p-3 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-left transition-colors cursor-pointer"
                >
                  <span className="font-bold text-amber-900 text-xs flex items-center gap-1">
                    ⚡ Dev Mock [Dev Only]
                  </span>
                  <span className="text-[11px] text-amber-700 mt-1">
                    Run offline test fixtures for development testing.
                  </span>
                </button>
              )}
            </div>
          </div>

          <details className="text-[11px] text-amber-800 cursor-pointer">
            <summary className="font-semibold hover:text-amber-950">
              Contest Device Setup: Chrome Built-in AI (Gemini Nano 4)
            </summary>
            <div className="mt-2 pl-4 border-l-2 border-amber-300 space-y-1 text-slate-700">
              <p>1. Open Google Chrome (v128+) on Windows, macOS, or Linux.</p>
              <p>2. In <code>chrome://flags</code>, enable <code>#prompt-api-for-gemini-nano</code>.</p>
              <p>3. In <code>chrome://flags</code>, set <code>#optimization-guide-on-device-model</code> to <strong>Enabled</strong>.</p>
              <p>4. In <code>chrome://components</code>, verify <strong>Optimization Guide On Device Model</strong> is updated.</p>
              <p>5. Click <strong>Initialize Model</strong> to verify local readiness before dispatch.</p>
            </div>
          </details>
        </div>
      )}

      {/* Side-by-side Note Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Note A Column */}
        <div className="bg-white rounded-xl border border-indigo-200 shadow-xs flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-indigo-50/60 border-b border-indigo-100 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center">
                A
              </span>
              <span className="text-sm font-semibold text-indigo-950">
                Consultation Note A (First Opinion)
              </span>
            </div>
            <div className="flex items-center space-x-2 text-xs text-slate-500">
              {/* Dictate Button for Note A */}
              <button
                type="button"
                onClick={() => (isDictatingA ? stopDictation() : startDictation('A'))}
                className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-all cursor-pointer ${
                  isDictatingA
                    ? 'bg-rose-100 text-rose-800 border-rose-300 shadow-xs'
                    : 'bg-white text-indigo-700 hover:bg-indigo-50 border-indigo-200 shadow-2xs'
                }`}
                title="Dictate Note A using browser speech recognition"
              >
                {isDictatingA ? (
                  <>
                    <MicOff className="w-3 h-3 text-rose-600 animate-pulse" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3 h-3 text-indigo-600" />
                    <span>Dictate A</span>
                  </>
                )}
              </button>

              <div className="flex items-center space-x-1 text-slate-400">
                <Calendar className="w-3.5 h-3.5" />
                <input
                  type="date"
                  value={dateA}
                  onChange={(e) => onChangeDateA(e.target.value)}
                  className="text-xs bg-white border border-slate-200 rounded px-2 py-0.5 text-slate-700 focus:outline-hidden focus:border-indigo-500"
                  placeholder="Visit Date"
                  title="Optional date of consultation A"
                />
              </div>
            </div>
          </div>

          <div className="p-4 flex-1 flex flex-col">
            <textarea
              value={noteA}
              onChange={(e) => onChangeNoteA(e.target.value)}
              maxLength={maxNoteChars}
              rows={14}
              placeholder="Paste or dictate the full text of Consultation Note A here (e.g. Assessment, Plan, Physical Exam findings, Recommendations)..."
              className={`w-full flex-1 p-3 text-xs leading-relaxed font-mono bg-slate-50/50 border rounded-lg focus:outline-hidden focus:bg-white transition-colors resize-y ${
                isDictatingA ? 'border-rose-400 ring-2 ring-rose-100 bg-rose-50/30' : 'border-slate-200 focus:border-indigo-500'
              }`}
            />
            <div className="mt-2 flex justify-between items-center text-[11px] text-slate-400">
              <span>On-Device Limit: {localInputMaxChars.toLocaleString()} chars (Max: {maxNoteChars.toLocaleString()})</span>
              <span className={noteA.length > localInputMaxChars ? 'text-amber-600 font-semibold' : ''}>
                {noteA.length.toLocaleString()} characters {noteA.length > localInputMaxChars && '(Requires Cloud Fallback)'}
              </span>
            </div>
          </div>
        </div>

        {/* Note B Column */}
        <div className="bg-white rounded-xl border border-teal-200 shadow-xs flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-teal-50/60 border-b border-teal-100 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-teal-600 text-white font-bold text-xs flex items-center justify-center">
                B
              </span>
              <span className="text-sm font-semibold text-teal-950">
                Consultation Note B (Second Opinion)
              </span>
            </div>
            <div className="flex items-center space-x-2 text-xs text-slate-500">
              {/* Dictate Button for Note B */}
              <button
                type="button"
                onClick={() => (isDictatingB ? stopDictation() : startDictation('B'))}
                className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-all cursor-pointer ${
                  isDictatingB
                    ? 'bg-rose-100 text-rose-800 border-rose-300 shadow-xs'
                    : 'bg-white text-teal-700 hover:bg-teal-50 border-teal-200 shadow-2xs'
                }`}
                title="Dictate Note B using browser speech recognition"
              >
                {isDictatingB ? (
                  <>
                    <MicOff className="w-3 h-3 text-rose-600 animate-pulse" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3 h-3 text-teal-600" />
                    <span>Dictate B</span>
                  </>
                )}
              </button>

              <div className="flex items-center space-x-1 text-slate-400">
                <Calendar className="w-3.5 h-3.5" />
                <input
                  type="date"
                  value={dateB}
                  onChange={(e) => onChangeDateB(e.target.value)}
                  className="text-xs bg-white border border-slate-200 rounded px-2 py-0.5 text-slate-700 focus:outline-hidden focus:border-teal-500"
                  placeholder="Visit Date"
                  title="Optional date of consultation B"
                />
              </div>
            </div>
          </div>

          <div className="p-4 flex-1 flex flex-col">
            <textarea
              value={noteB}
              onChange={(e) => onChangeNoteB(e.target.value)}
              maxLength={maxNoteChars}
              rows={14}
              placeholder="Paste or dictate the full text of Consultation Note B here (e.g. Second opinion recommendations, revised plan, testing recommendations)..."
              className={`w-full flex-1 p-3 text-xs leading-relaxed font-mono bg-slate-50/50 border rounded-lg focus:outline-hidden focus:bg-white transition-colors resize-y ${
                isDictatingB ? 'border-rose-400 ring-2 ring-rose-100 bg-rose-50/30' : 'border-slate-200 focus:border-teal-500'
              }`}
            />
            <div className="mt-2 flex justify-between items-center text-[11px] text-slate-400">
              <span>On-Device Limit: {localInputMaxChars.toLocaleString()} chars (Max: {maxNoteChars.toLocaleString()})</span>
              <span className={noteB.length > localInputMaxChars ? 'text-amber-600 font-semibold' : ''}>
                {noteB.length.toLocaleString()} characters {noteB.length > localInputMaxChars && '(Requires Cloud Fallback)'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Inference Engine Selection Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2 text-slate-700">
          <span className="font-semibold text-slate-900">Inference Mode:</span>
          <span className="text-slate-500">
            {executionMode === 'ONLY_ON_DEVICE'
              ? 'On-Device Only (strictly private, clinical notes never sent to cloud)'
              : executionMode === 'SIMULATED_DEV_MOCK'
              ? 'Dev Mock (Local synthetic test fixtures)'
              : 'Hybrid Fallback (On-device with explicit payload cloud fallback)'}
          </span>
          {cloudConsentGranted && executionMode === 'PREFER_ON_DEVICE' && (
            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded border border-emerald-300">
              Cloud Consent Active
            </span>
          )}
        </div>

        {onSelectExecutionMode && (
          <div className="flex items-center space-x-1.5 shrink-0 bg-slate-50 p-1 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => onSelectExecutionMode('ONLY_ON_DEVICE')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                executionMode === 'ONLY_ON_DEVICE'
                  ? 'bg-white shadow-xs text-teal-800 font-semibold border border-teal-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              On-Device Only (Private)
            </button>
            <button
              type="button"
              onClick={() => onSelectExecutionMode('PREFER_ON_DEVICE')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                executionMode === 'PREFER_ON_DEVICE'
                  ? 'bg-white shadow-xs text-indigo-800 font-semibold border border-indigo-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hybrid Fallback
            </button>
            {isDev && (
              <button
                type="button"
                onClick={() => onSelectExecutionMode('SIMULATED_DEV_MOCK')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  executionMode === 'SIMULATED_DEV_MOCK'
                    ? 'bg-white shadow-xs text-amber-800 font-semibold border border-amber-300'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Dev Mock
              </button>
            )}
          </div>
        )}
      </div>

      {/* Same Issue Confirmation Checkbox */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start space-x-3">
        <input
          type="checkbox"
          id="same-issue-check"
          checked={sameIssueConfirmed}
          onChange={(e) => onToggleSameIssue(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
        />
        <label htmlFor="same-issue-check" className="text-xs text-slate-700 leading-relaxed cursor-pointer">
          <span className="font-semibold text-slate-900">
            I confirm that both consultation notes refer to the same medical issue, patient, and clinical condition.
          </span>
          <span className="block text-slate-500 text-[11px] mt-0.5">
            OpinionBridge requires notes to concern the same underlying clinical question before comparing evidence.
          </span>
        </label>
      </div>

      {/* Bottom Action Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-200">
        <div className="text-xs text-slate-500">
          {!sameIssueConfirmed && (
            <span className="text-amber-700 font-medium">
              * Please confirm both notes refer to the same clinical issue.
            </span>
          )}
          {sameIssueConfirmed && (noteA.trim().length < 30 || noteB.trim().length < 30) && (
            <span className="text-slate-500">
              * Please enter at least 30 characters for both Note A and Note B.
            </span>
          )}
          {canExtract && (
            <span className="text-teal-700 font-medium flex items-center gap-1.5">
              ✓ Ready for clinical evidence extraction ({executionMode === 'ONLY_ON_DEVICE' ? 'Local AI' : 'Hybrid AI'}).
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onExtract}
          disabled={!canExtract}
          className={`inline-flex items-center space-x-2 px-6 py-2.5 rounded-lg text-xs font-semibold shadow-xs transition-all cursor-pointer ${
            canExtract
              ? 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-md'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          {isExtracting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-white" />
              <span>Extracting Evidence...</span>
            </>
          ) : (
            <>
              <span>Extract Clinical Evidence</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
