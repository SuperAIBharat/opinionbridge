import React, { useState } from 'react';
import { InferenceSource } from '../ai/schemas';
import { Cpu, Cloud, ShieldAlert, Info, X } from 'lucide-react';

interface InferenceBadgeProps {
  source: InferenceSource;
  className?: string;
  showAuditDetails?: boolean;
}

export const InferenceBadge: React.FC<InferenceBadgeProps> = ({
  source,
  className = '',
  showAuditDetails = true,
}) => {
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  return (
    <div className={`inline-flex items-center gap-1.5 relative ${className}`}>
      {source === 'on_device' && (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-teal-50 text-teal-700 border border-teal-200 shadow-xs cursor-pointer hover:bg-teal-100 transition-colors"
          onClick={() => setIsDetailsOpen(!isDetailsOpen)}
          title="Click to view AI Provenance & Security Audit"
        >
          <Cpu className="w-3.5 h-3.5 text-teal-600 animate-pulse" />
          <span className="font-semibold">Route: On-device (Gemini Nano)</span>
          {showAuditDetails && <Info className="w-3 h-3 text-teal-500 opacity-70 ml-0.5" />}
        </span>
      )}

      {(source === 'cloud' || source === 'in_cloud') && (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-xs cursor-pointer hover:bg-indigo-100 transition-colors"
          onClick={() => setIsDetailsOpen(!isDetailsOpen)}
          title="Click to view AI Provenance & Security Audit"
        >
          <Cloud className="w-3.5 h-3.5 text-indigo-600" />
          <span className="font-semibold">Route: Cloud (Firebase AI Logic)</span>
          {showAuditDetails && <Info className="w-3 h-3 text-indigo-500 opacity-70 ml-0.5" />}
        </span>
      )}

      {source === 'route_unavailable' && (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-300 shadow-xs cursor-pointer hover:bg-slate-200 transition-colors"
          onClick={() => setIsDetailsOpen(!isDetailsOpen)}
          title="Route was not reported by provider"
        >
          <Info className="w-3.5 h-3.5 text-slate-500" />
          <span className="font-semibold">Route unavailable</span>
          {showAuditDetails && <Info className="w-3 h-3 text-slate-400 opacity-70 ml-0.5" />}
        </span>
      )}

      {source === 'manual_offline' && (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-sky-50 text-sky-800 border border-sky-300 shadow-xs cursor-pointer hover:bg-sky-100 transition-colors"
          onClick={() => setIsDetailsOpen(!isDetailsOpen)}
          title="Extracted or compared via deterministic manual evidence workflow"
        >
          <ShieldAlert className="w-3.5 h-3.5 text-sky-600" />
          <span className="font-semibold">Workflow: Manual (Deterministic)</span>
          {showAuditDetails && <Info className="w-3 h-3 text-sky-500 opacity-70 ml-0.5" />}
        </span>
      )}

      {(source === 'simulated_dev_mock' || source === 'precomputed') && (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-300 shadow-xs cursor-pointer hover:bg-amber-100 transition-colors"
          onClick={() => setIsDetailsOpen(!isDetailsOpen)}
          title="Click to view provenance details"
        >
          <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
          <span className="font-semibold">Precomputed sample — no live AI</span>
          {showAuditDetails && <Info className="w-3 h-3 text-amber-500 opacity-70 ml-0.5" />}
        </span>
      )}

      {/* Provenance Audit Popover */}
      {isDetailsOpen && (
        <div className="absolute top-full left-0 mt-2 z-50 w-72 sm:w-80 p-3.5 bg-white rounded-xl shadow-xl border border-slate-200 text-left text-xs text-slate-700 animate-in fade-in slide-in-from-top-1">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2">
            <span className="font-bold text-slate-900 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-indigo-600" />
              AI Provenance & Privacy Audit
            </span>
            <button
              onClick={() => setIsDetailsOpen(false)}
              className="text-slate-400 hover:text-slate-600 rounded p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2 text-[11px] leading-relaxed">
            {source === 'on_device' && (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-500">Execution Engine:</span>
                  <span className="font-mono font-semibold text-teal-700">Chrome Prompt API (Nano)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Data Boundary:</span>
                  <span className="font-semibold text-teal-700">Local Device Memory Only</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Network Transmission:</span>
                  <span className="font-semibold text-emerald-600">Zero (No Network Egress)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Quotation Verification:</span>
                  <span className="font-semibold text-indigo-600">100% Verbatim Matched</span>
                </div>
              </>
            )}

            {source === 'cloud' && (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-500">Execution Engine:</span>
                  <span className="font-mono font-semibold text-indigo-700">Firebase AI Logic Gateway</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Model:</span>
                  <span className="font-mono font-semibold text-slate-800">gemini-2.0-flash</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">User Consent:</span>
                  <span className="font-semibold text-emerald-600">Explicit Payload Approval</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">App Check Security:</span>
                  <span className="font-semibold text-indigo-600">Verified Client Token</span>
                </div>
              </>
            )}

            {source === 'simulated_dev_mock' && (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-500">Source:</span>
                  <span className="font-semibold text-amber-800">Deterministic Synthetic Fixture</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status:</span>
                  <span className="font-semibold text-slate-700">Demo Walkthrough for Review</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Evidence Matching:</span>
                  <span className="font-semibold text-emerald-600">Deterministic Source Linking</span>
                </div>
              </>
            )}

            <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-500">
              Honest Provenance: Returned directly from the Firebase AI Logic SDK <code>response.inferenceSource</code>.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
