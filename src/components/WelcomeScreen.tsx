import React from 'react';
import {
  FileText,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Cpu,
  Sparkles,
  HelpCircle,
} from 'lucide-react';
import { LocalAIStatus } from '../ai/schemas';

interface WelcomeScreenProps {
  onStartBlank: () => void;
  onLoadSyntheticExample: () => void;
  onInstantWalkthrough?: () => void;
  onRunLiveHybridDemo?: () => void;
  localStatus: LocalAIStatus;
  localProgress: number | null;
  onPrepareLocalAI: () => void;
  localErrorMessage: string;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onStartBlank,
  onLoadSyntheticExample,
  onInstantWalkthrough,
  onRunLiveHybridDemo,
  localStatus,
  localProgress,
  onPrepareLocalAI,
  localErrorMessage,
}) => {
  return (
    <div className="max-w-4xl mx-auto py-10 px-4 sm:px-6 space-y-8">
      {/* Hero Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4 text-indigo-600" />
          <span>Privacy-First Medical Consultation Comparison</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Bridge the Gap Between Two Medical Opinions
        </h1>
        <p className="text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
          OpinionBridge helps patients understand documented differences between two clinical consultation notes, verifying quotes against original sources and preparing neutral questions for your next doctor’s visit.
        </p>
      </div>

      {/* Scope Limitation & Boundaries Card */}
      <div className="bg-amber-50/70 border border-amber-200/90 rounded-xl p-5 text-amber-950 space-y-2">
        <div className="flex items-center space-x-2 text-amber-900 font-semibold text-sm">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />
          <span>Strict Clinical & Operational Boundaries</span>
        </div>
        <p className="text-xs leading-relaxed text-amber-900">
          OpinionBridge is an evidence-organizing tool, <strong>not a medical device or doctor</strong>. It does not diagnose, judge which physician is correct, evaluate urgency, recommend treatment changes, or rank clinicians. An omission in one note is not a disagreement. All findings must be reviewed by you before discussion with a qualified healthcare professional.
        </p>
      </div>

      {/* Two Primary Actions: Try a sample & Compare my notes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {/* Card 1: Try a sample comparison */}
        <div className="bg-white border-2 border-indigo-200 hover:border-indigo-400 rounded-2xl p-6 shadow-sm flex flex-col justify-between transition-all">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-200">
                Synthetic and precomputed
              </span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Try a sample comparison
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Explore an instant walkthrough with clearly labeled synthetic cardiology notes (Dr. Chen & Dr. Vance). Demonstrates concept matching, timeline context, and neutral clinician question drafting.
              </p>
              <p className="text-[11px] text-indigo-600 font-medium mt-2">
                * Precomputed sample — no live AI (or run live hybrid demo).
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={onInstantWalkthrough || onLoadSyntheticExample}
              className="w-full inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs cursor-pointer"
            >
              <span>Try a sample comparison</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onRunLiveHybridDemo || onLoadSyntheticExample}
              className="w-full inline-flex items-center justify-center space-x-2 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Run live hybrid demo</span>
            </button>
          </div>
        </div>

        {/* Card 2: Compare my notes */}
        <div className="bg-white border-2 border-teal-200 hover:border-teal-400 rounded-2xl p-6 shadow-sm flex flex-col justify-between transition-all">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-100 text-teal-800 border border-teal-200">
                Memory-Only & Private
              </span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Compare my notes
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Paste two consultation notes regarding the same medical issue. Notes remain strictly in volatile browser memory by default with ONLY_ON_DEVICE enforcement.
              </p>
              <p className="text-[11px] text-teal-700 font-medium mt-2">
                * Zero cloud transmission. Works with on-device AI or manual review without sign-in.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onStartBlank}
            className="mt-6 w-full inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-teal-600 text-white hover:bg-teal-700 transition-colors shadow-xs cursor-pointer"
          >
            <span>Compare my notes</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Local AI Hardware & Readiness Status */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                On-Device AI Capability (Chrome Gemini Nano)
              </h3>
              <p className="text-xs text-slate-500">
                Private on-device inference default. Manual comparison, quote review, and question templates work without AI or sign-in.
              </p>
            </div>
          </div>

          <button
            onClick={onPrepareLocalAI}
            className={`inline-flex items-center justify-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              localStatus === 'ready'
                ? 'bg-teal-50 text-teal-700 border-teal-300 hover:bg-teal-100'
                : localStatus === 'downloading'
                ? 'bg-amber-50 text-amber-700 border-amber-300 animate-pulse'
                : localStatus === 'downloadable' || localStatus === 'download_required'
                ? 'bg-blue-50 text-blue-700 border-blue-300 hover:bg-blue-100'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>
              {localStatus === 'ready'
                ? 'Ready'
                : localStatus === 'downloading'
                ? `Downloading (${localProgress ?? 0}%)`
                : localStatus === 'downloadable' || localStatus === 'download_required'
                ? 'Download required'
                : localStatus === 'checking'
                ? 'Inspecting Device AI...'
                : 'Unavailable / Inspect'}
            </span>
          </button>
        </div>

        {/* Status Message */}
        <div className="text-xs text-slate-600 bg-slate-50 p-3.5 rounded-lg border border-slate-200/80 space-y-2">
          <div className="flex items-center gap-1.5 font-medium text-slate-800">
            <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
            <span>Detected Status:</span>
            <span
              className={`font-semibold ${
                localStatus === 'ready'
                  ? 'text-teal-700'
                  : localStatus === 'downloading'
                  ? 'text-amber-700'
                  : localStatus === 'downloadable' || localStatus === 'download_required'
                  ? 'text-blue-700'
                  : 'text-slate-700'
              }`}
            >
              {localStatus === 'ready'
                ? 'Ready — on-device model loaded and ready for private extraction.'
                : localStatus === 'downloading'
                ? `Downloading (${localProgress ?? 0}%) in background...`
                : localStatus === 'downloadable' || localStatus === 'download_required'
                ? 'Download required — Prompt API available; model component needs Chrome download.'
                : 'Unavailable — Chrome Prompt API not active. Manual mode and cloud fallback available.'}
            </span>
          </div>
          {localErrorMessage && (
            <p className="text-slate-500 text-[11px] mt-1">{localErrorMessage}</p>
          )}

          {/* Verified Chrome & Firebase AI Logic Setup Guide */}
          <details className="text-[11px] text-slate-600 cursor-pointer pt-1 border-t border-slate-200">
            <summary className="font-semibold text-indigo-700 hover:text-indigo-900">
              Contest Device Setup: Chrome Built-in AI (Gemini Nano 4) & Firebase AI Logic
            </summary>
            <div className="mt-2 pl-3 border-l-2 border-indigo-300 space-y-1 text-slate-700 text-[10px]">
              <p>1. Open Google Chrome Desktop (v128+) on Windows, macOS, or Linux.</p>
              <p>2. Set <code>chrome://flags/#prompt-api-for-gemini-nano</code> to <strong>Enabled</strong>.</p>
              <p>3. Set <code>chrome://flags/#optimization-guide-on-device-model</code> to <strong>Enabled</strong>.</p>
              <p>4. In <code>chrome://components</code>, click <em>Check for update</em> on <strong>Optimization Guide On Device Model</strong>.</p>
              <p>5. Click <strong>Initialize Model</strong> above after user gesture to confirm readiness.</p>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
};
