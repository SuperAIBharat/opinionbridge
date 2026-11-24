import React, { useState } from 'react';
import {
  Statement,
  ReviewStatus,
  InferenceSource,
} from '../ai/schemas';
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  ArrowRight,
  MessageSquare,
  ArrowLeft,
  Loader2,
  AlertTriangle,
  CheckCheck,
} from 'lucide-react';
import { InferenceBadge } from './InferenceBadge';
import { PharmacologyTransparencyCard } from './PharmacologyTransparencyCard';

interface ReviewEvidenceScreenProps {
  statements: Statement[];
  onUpdateStatementStatus: (id: string, status: ReviewStatus) => void;
  onUpdatePatientCorrection: (id: string, correction: string) => void;
  onConfirmAll: () => void;
  onProceedToCompare: () => void;
  onBackToInput: () => void;
  isComparing: boolean;
  inferenceSource: InferenceSource;
  warnings?: string[];
}

export const ReviewEvidenceScreen: React.FC<ReviewEvidenceScreenProps> = ({
  statements,
  onUpdateStatementStatus,
  onUpdatePatientCorrection,
  onConfirmAll,
  onProceedToCompare,
  onBackToInput,
  isComparing,
  inferenceSource,
  warnings = [],
}) => {
  const [filter, setFilter] = useState<'ALL' | 'A' | 'B'>('ALL');
  const [activeCorrectionId, setActiveCorrectionId] = useState<string | null>(null);

  const filteredStatements = statements.filter((s) => {
    if (filter === 'A') return s.noteId === 'A';
    if (filter === 'B') return s.noteId === 'B';
    return true;
  });

  const totalA = statements.filter((s) => s.noteId === 'A').length;
  const confirmedA = statements.filter((s) => s.noteId === 'A' && s.reviewStatus === 'confirmed').length;
  const pendingA = statements.filter((s) => s.noteId === 'A' && s.reviewStatus === 'pending').length;

  const totalB = statements.filter((s) => s.noteId === 'B').length;
  const confirmedB = statements.filter((s) => s.noteId === 'B' && s.reviewStatus === 'confirmed').length;
  const pendingB = statements.filter((s) => s.noteId === 'B' && s.reviewStatus === 'pending').length;

  const confirmedCount = confirmedA + confirmedB;
  const pendingCount = pendingA + pendingB;
  const rejectedCount = statements.filter((s) => s.reviewStatus === 'rejected').length;

  const hasConfirmedA = confirmedA > 0;
  const hasConfirmedB = confirmedB > 0;
  const canCompare = (hasConfirmedA || hasConfirmedB) && confirmedCount > 0 && !isComparing;

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Screen Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-3">
            <h2 className="text-xl font-bold text-slate-900">
              Step 2: Review Extracted Evidence
            </h2>
            <InferenceBadge source={inferenceSource} />
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Carefully verify each extracted statement against your records. Only confirmed statements will be evaluated in the comparison.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onBackToInput}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Edit Notes</span>
          </button>
          <button
            type="button"
            onClick={onConfirmAll}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200 transition-colors shadow-2xs cursor-pointer"
            title="Confirm all verified quotes across Note A and Note B"
          >
            <CheckCheck className="w-4 h-4 text-teal-600" />
            <span>Confirm All Verified Quotes</span>
          </button>
        </div>
      </div>

      {/* False-Omission Guardrail Alert: Note has 0 confirmed statements while pending statements exist */}
      {((confirmedA === 0 && pendingA > 0) || (confirmedB === 0 && pendingB > 0)) && (
        <div className="p-4 bg-amber-50 border-2 border-amber-300 rounded-xl text-xs text-amber-950 space-y-2 shadow-xs">
          <div className="flex items-center space-x-2 font-bold text-amber-900 text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Review Guardrail: Incomplete Evidence Confirmation Warning</span>
          </div>
          {confirmedA === 0 && pendingA > 0 && (
            <p className="leading-relaxed">
              ⚠️ <strong>Note A has {pendingA} unreviewed statement(s)</strong> (0 confirmed). Proceeding now will exclude Note A's findings and will not evaluate Note A's documented clinical plan.
            </p>
          )}
          {confirmedB === 0 && pendingB > 0 && (
            <p className="leading-relaxed">
              ⚠️ <strong>Note B has {pendingB} unreviewed statement(s)</strong> (0 confirmed). Proceeding now will exclude Note B's findings and will not evaluate Note B's documented clinical plan.
            </p>
          )}
          <p className="text-[11px] text-amber-800">
            Click <strong>"Confirm All Verified Quotes"</strong> above or individually confirm statements from both notes to avoid false omission findings.
          </p>
        </div>
      )}

      {/* Warnings & Integrity Notices */}
      {warnings.length > 0 && (
        <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-1">
          <p className="font-semibold flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4 text-amber-700" />
            <span>Verification Notices:</span>
          </p>
          <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
            {warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Per-Note Confirmation Counters & Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-medium text-slate-700">Confirmation Counts:</span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-900 font-semibold">
            Note A: {confirmedA}/{totalA} confirmed {pendingA > 0 && `(${pendingA} pending)`}
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-teal-50 border border-teal-200 text-teal-900 font-semibold">
            Note B: {confirmedB}/{totalB} confirmed {pendingB > 0 && `(${pendingB} pending)`}
          </span>
          <span className="text-slate-500 text-[11px]">
            ({pendingCount} pending total, {rejectedCount} excluded)
          </span>
        </div>

        <div className="flex items-center space-x-1 border border-slate-200 rounded-lg p-0.5 bg-slate-50 text-xs shrink-0">
          <button
            type="button"
            onClick={() => setFilter('ALL')}
            className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
              filter === 'ALL'
                ? 'bg-white shadow-xs font-semibold text-slate-900'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            All Statements ({statements.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('A')}
            className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
              filter === 'A'
                ? 'bg-white shadow-xs font-semibold text-indigo-700'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Note A ({totalA})
          </button>
          <button
            type="button"
            onClick={() => setFilter('B')}
            className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
              filter === 'B'
                ? 'bg-white shadow-xs font-semibold text-teal-700'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Note B ({totalB})
          </button>
        </div>
      </div>

      {/* Statements List */}
      <div className="space-y-3">
        {filteredStatements.map((stmt) => {
          const isNoteA = stmt.noteId === 'A';
          const isConfirmed = stmt.reviewStatus === 'confirmed';
          const isRejected = stmt.reviewStatus === 'rejected';

          return (
            <div
              key={stmt.id}
              className={`p-4 rounded-xl border transition-all ${
                isRejected
                  ? 'bg-slate-50/60 border-slate-200 opacity-60'
                  : isConfirmed
                  ? 'bg-white border-teal-200 shadow-xs'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        isNoteA
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-teal-100 text-teal-800'
                      }`}
                    >
                      Note {stmt.noteId}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      {stmt.id}
                    </span>
                    <span className="text-xs font-semibold text-slate-800">
                      {stmt.topic}
                    </span>
                  </div>

                  {/* Verbatim Source Quote */}
                  <div className="pl-3 border-l-2 border-slate-300 py-1">
                    <p className="text-xs font-serif italic text-slate-900 leading-relaxed">
                      "{stmt.exactQuote}"
                    </p>
                  </div>

                  {/* Metadata: Date and Certainty */}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-0.5">
                    {stmt.dateText && (
                      <span>
                        <strong className="text-slate-600">Documented Date:</strong>{' '}
                        {stmt.dateText}
                      </span>
                    )}
                    {stmt.certaintyText && (
                      <span>
                        <strong className="text-slate-600">Certainty / Framing:</strong>{' '}
                        {stmt.certaintyText}
                      </span>
                    )}
                  </div>

                  {/* Patient Clarification (explicitly identified, never clinician-quoted) */}
                  {stmt.patientCorrection && (
                    <div className="mt-2 p-2 rounded-md bg-amber-50/80 border border-amber-200 text-xs text-amber-950">
                      <span className="font-semibold text-amber-900">
                        Patient Clarification (Authored by patient, not a clinician quotation):
                      </span>{' '}
                      {stmt.patientCorrection}
                    </div>
                  )}

                  {/* Correction input box */}
                  {activeCorrectionId === stmt.id && (
                    <div className="mt-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                      <label className="block text-[11px] font-medium text-slate-700">
                        Add Patient Clarification / Context Note (Authored by patient):
                      </label>
                      <input
                        type="text"
                        value={stmt.patientCorrection || ''}
                        onChange={(e) =>
                          onUpdatePatientCorrection(stmt.id, e.target.value)
                        }
                        placeholder="e.g. Doctor mentioned taking this with meals, or corrected date..."
                        className="w-full text-xs p-2 rounded border border-slate-300 bg-white focus:outline-hidden focus:border-indigo-500"
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setActiveCorrectionId(null)}
                          className="px-2.5 py-1 text-[11px] rounded bg-slate-200 text-slate-700 hover:bg-slate-300 cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Review Controls */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0 pt-1">
                  <div className="flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => onUpdateStatementStatus(stmt.id, 'confirmed')}
                      className={`inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                        isConfirmed
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-teal-50 hover:text-teal-700'
                      }`}
                      title="Confirm this finding as accurate and include in comparison"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Confirm</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onUpdateStatementStatus(stmt.id, 'rejected')}
                      className={`inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                        isRejected
                          ? 'bg-slate-700 text-white border-slate-700'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-rose-50 hover:text-rose-700'
                      }`}
                      title="Reject or exclude this statement from comparison"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Exclude</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveCorrectionId(
                        activeCorrectionId === stmt.id ? null : stmt.id
                      )
                    }
                    className="text-[11px] text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>
                      {stmt.patientCorrection ? 'Edit Note' : 'Add Note'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Phase 2: Pharmacology & Pricing Transparency Panel */}
      <PharmacologyTransparencyCard statements={statements} />

      {/* Bottom Sticky Action Bar */}
      <div className="sticky bottom-4 bg-white/95 backdrop-blur-xs p-4 rounded-xl border border-slate-300 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-xs text-slate-600">
          <span className="font-semibold text-slate-900">
            {confirmedCount} of {statements.length} statements confirmed (Note A: {confirmedA}/{totalA}, Note B: {confirmedB}/{totalB}).
          </span>{' '}
          {confirmedCount === 0 && (
            <span className="text-amber-700">
              Please confirm at least one statement to proceed.
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!canCompare}
          onClick={onProceedToCompare}
          className={`inline-flex items-center justify-center space-x-2 px-6 py-2.5 rounded-lg text-xs font-semibold shadow-xs transition-all ${
            canCompare
              ? 'bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          {isComparing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-white" />
              <span>Comparing Documented Evidence...</span>
            </>
          ) : (
            <>
              <span>Proceed to Comparison ({confirmedCount} Confirmed)</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
