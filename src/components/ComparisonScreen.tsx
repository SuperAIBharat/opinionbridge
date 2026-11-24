import React, { useState } from 'react';
import {
  Comparison,
  Statement,
  ComparisonRelationship,
  InferenceSource,
} from '../ai/schemas';
import {
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  Calendar,
  AlertCircle,
  Cpu,
  Cloud,
  ShieldAlert,
  BookOpen,
} from 'lucide-react';
import { InferenceBadge } from './InferenceBadge';
import { MedicalGlossaryModal } from './MedicalGlossaryModal';

interface ComparisonScreenProps {
  comparisons: Comparison[];
  statements: Statement[];
  dateA?: string;
  dateB?: string;
  onProceedToQuestions: () => void;
  onBackToReview: () => void;
  onToggleRejectComparison?: (id: string) => void;
  inferenceSource: InferenceSource;
  extractionSourceA?: InferenceSource;
  extractionSourceB?: InferenceSource;
  warnings?: string[];
}

export const ComparisonScreen: React.FC<ComparisonScreenProps> = ({
  comparisons,
  statements,
  dateA,
  dateB,
  onProceedToQuestions,
  onBackToReview,
  onToggleRejectComparison,
  inferenceSource,
  extractionSourceA = 'on_device',
  extractionSourceB = 'on_device',
  warnings = [],
}) => {
  const [selectedStatement, setSelectedStatement] = useState<Statement | null>(null);
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);

  const statementMap = new Map<string, Statement>(
    statements.map((s) => [s.id, s])
  );

  const pendingA = statements.filter((s) => s.noteId === 'A' && s.reviewStatus === 'pending').length;
  const pendingB = statements.filter((s) => s.noteId === 'B' && s.reviewStatus === 'pending').length;

  const getRelationshipBadge = (relation: ComparisonRelationship) => {
    switch (relation) {
      case 'consistent_across_notes':
      case 'appears_consistent':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800 border border-teal-200">
            Consistent Across Notes
          </span>
        );
      case 'change_over_time':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-900 border border-blue-200">
            Change Over Time
          </span>
        );
      case 'explicit_difference':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-900 border border-indigo-200">
            Explicit Difference
          </span>
        );
      case 'documented_in_one_note_only':
      case 'mentioned_in_one_note':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-300">
            Documented in One Note Only
          </span>
        );
      case 'insufficient_reviewed_evidence':
      case 'insufficient_context':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300">
            Insufficient Reviewed Evidence
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-300">
            {String(relation)}
          </span>
        );
    }
  };

  const renderSourceChip = (source: InferenceSource) => {
    if (source === 'on_device') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
          <Cpu className="w-3 h-3 text-teal-600" />
          <span>On-Device (Nano)</span>
        </span>
      );
    }
    if (source === 'cloud') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
          <Cloud className="w-3 h-3 text-indigo-600" />
          <span>Cloud (Firebase AI)</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-300">
        <ShieldAlert className="w-3 h-3 text-amber-600" />
        <span>Example walkthrough — no live inference</span>
      </span>
    );
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-3">
            <h2 className="text-xl font-bold text-slate-900">
              Step 3: Side-by-Side Comparison
            </h2>
            <InferenceBadge source={inferenceSource} />
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Review side-by-side evidence with neutral clinical relationship classifications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsGlossaryOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-teal-50 text-teal-800 hover:bg-teal-100 border border-teal-200 transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-teal-700" />
            <span>Jargon Buster (Glossary)</span>
          </button>
          <button
            type="button"
            onClick={onBackToReview}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Evidence</span>
          </button>
          <button
            type="button"
            onClick={onProceedToQuestions}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs cursor-pointer"
          >
            <span>Prepare Clinician Questions</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Honest Per-Step Provenance Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2 text-slate-700">
          <span className="font-semibold text-slate-900">Per-Step Inference Provenance:</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-1.5">
            <span className="text-slate-500 text-[11px]">Note A Extraction:</span>
            {renderSourceChip(extractionSourceA)}
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="text-slate-500 text-[11px]">Note B Extraction:</span>
            {renderSourceChip(extractionSourceB)}
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="text-slate-500 text-[11px]">Comparison & Questions:</span>
            {renderSourceChip(inferenceSource)}
          </div>
        </div>
      </div>

      {/* Temporal Context Banner if dates provided */}
      {(dateA || dateB) && (
        <div className="p-3 bg-slate-100 rounded-lg text-xs text-slate-700 flex items-center space-x-2 border border-slate-200">
          <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
          <span>
            <strong>Timeline Context:</strong> Consultation A was dated{' '}
            <strong>{dateA || 'Unspecified'}</strong>; Consultation B was dated{' '}
            <strong>{dateB || 'Unspecified'}</strong>. Differences may reflect evolving symptoms or response to initial therapy rather than diagnostic disagreement.
          </span>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
          <p className="font-semibold mb-1">Comparison Validation Notices:</p>
          <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
            {warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Comparisons Grid */}
      <div className="space-y-6">
        {comparisons.map((comp) => {
          const citedStatements = comp.statementIds
            .map((id) => statementMap.get(id))
            .filter((s): s is Statement => Boolean(s));

          const stmtsA = citedStatements.filter((s) => s.noteId === 'A');
          const stmtsB = citedStatements.filter((s) => s.noteId === 'B');

          const isRejected = comp.userRejected === true;

          return (
            <div
              key={comp.id}
              className={`bg-white rounded-xl border shadow-xs overflow-hidden transition-all ${
                isRejected
                  ? 'border-slate-300 opacity-60 bg-slate-50/50'
                  : comp.flaggedForReview
                  ? 'border-amber-300'
                  : 'border-slate-200'
              }`}
            >
              {/* Comparison Header */}
              <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <span className={`text-sm font-bold ${isRejected ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                    {comp.topic}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    ({comp.id})
                  </span>
                  {comp.clinicalConcept && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-700">
                      {comp.clinicalConcept}
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  {getRelationshipBadge(comp.relation)}
                  {onToggleRejectComparison && (
                    <button
                      type="button"
                      onClick={() => onToggleRejectComparison(comp.id)}
                      className={`text-xs px-2.5 py-1 rounded-md font-semibold border transition-colors cursor-pointer ${
                        isRejected
                          ? 'bg-slate-200 text-slate-700 border-slate-300 hover:bg-slate-300'
                          : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                      }`}
                    >
                      {isRejected ? 'Restore' : 'Reject Pairing'}
                    </button>
                  )}
                </div>
              </div>

              {/* Flagged For Review Notice */}
              {comp.flaggedForReview && (
                <div className="px-5 py-2.5 bg-amber-50 border-b border-amber-200 text-amber-900 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    <strong>Flagged for Review:</strong> {comp.reviewFlagReason || 'Verification check failed. Please inspect.'}
                  </span>
                </div>
              )}

              {isRejected && (
                <div className="px-5 py-2 bg-slate-100 text-slate-600 text-xs italic border-b border-slate-200">
                  This pairing was rejected by the user. It is excluded from clinician questions and the final printable discussion sheet.
                </div>
              )}

              <div className="p-5 space-y-4">
                {/* Side-by-side Evidence Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Note A Evidence Box */}
                  <div className="p-3.5 rounded-lg border border-indigo-100 bg-indigo-50/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] flex items-center justify-center font-bold">
                          A
                        </span>
                        Note A Evidence
                      </span>
                    </div>

                    {stmtsA.length > 0 ? (
                      <div className="space-y-2">
                        {stmtsA.map((s) => (
                          <div
                            key={s.id}
                            onClick={() => setSelectedStatement(s)}
                            className="text-xs p-2.5 rounded bg-white border border-indigo-100 hover:border-indigo-300 cursor-pointer transition-colors shadow-2xs"
                            title="Click to view full quotation details"
                          >
                            <p className="font-serif italic text-slate-800">
                              "{s.exactQuote}"
                            </p>
                            <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                              <span>{s.id}</span>
                              <span className="text-indigo-600 flex items-center gap-0.5">
                                View details <ExternalLink className="w-2.5 h-2.5" />
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs italic text-slate-500 py-2">
                        {pendingA > 0
                          ? `Note A has ${pendingA} unreviewed statement(s). Confirm in Step 2 to evaluate Note A on this topic.`
                          : 'Not explicitly addressed in Note A confirmed evidence.'}
                      </p>
                    )}
                  </div>

                  {/* Note B Evidence Box */}
                  <div className="p-3.5 rounded-lg border border-teal-100 bg-teal-50/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-teal-900 flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-full bg-teal-600 text-white text-[10px] flex items-center justify-center font-bold">
                          B
                        </span>
                        Note B Evidence
                      </span>
                    </div>

                    {stmtsB.length > 0 ? (
                      <div className="space-y-2">
                        {stmtsB.map((s) => (
                          <div
                            key={s.id}
                            onClick={() => setSelectedStatement(s)}
                            className="text-xs p-2.5 rounded bg-white border border-teal-100 hover:border-teal-300 cursor-pointer transition-colors shadow-2xs"
                            title="Click to view full quotation details"
                          >
                            <p className="font-serif italic text-slate-800">
                              "{s.exactQuote}"
                            </p>
                            <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                              <span>{s.id}</span>
                              <span className="text-teal-600 flex items-center gap-0.5">
                                View details <ExternalLink className="w-2.5 h-2.5" />
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs italic text-slate-500 py-2">
                        {pendingB > 0
                          ? `Note B has ${pendingB} unreviewed statement(s). Confirm in Step 2 to evaluate Note B on this topic.`
                          : 'Not explicitly addressed in Note B confirmed evidence.'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Plain-Language Explanation */}
                <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200/80 space-y-1">
                  <span className="text-xs font-semibold text-slate-800">
                    Plain-Language Summary:
                  </span>
                  <p className="text-xs leading-relaxed text-slate-700">
                    {comp.plainLanguageSummary}
                  </p>
                </div>

                {/* Caveat & Clinical Nuance */}
                <div className="flex items-start space-x-2 text-xs text-slate-500 bg-slate-50/50 p-2.5 rounded-md border border-slate-200">
                  <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span className="text-[11px] leading-relaxed">
                    <strong>Caveat:</strong> {comp.caveat}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Statement Detail Drawer / Modal */}
      {selectedStatement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4 border border-slate-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <div className="flex items-center space-x-2">
                <span
                  className={`px-2 py-0.5 rounded text-xs font-bold ${
                    selectedStatement.noteId === 'A'
                      ? 'bg-indigo-100 text-indigo-800'
                      : 'bg-teal-100 text-teal-800'
                  }`}
                >
                  Note {selectedStatement.noteId}
                </span>
                <span className="text-xs font-mono text-slate-400">
                  {selectedStatement.id}
                </span>
                <h4 className="text-sm font-bold text-slate-900">
                  {selectedStatement.topic}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStatement(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-semibold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Verbatim Quote:
              </span>
              <p className="text-xs font-serif italic text-slate-900 leading-relaxed">
                "{selectedStatement.exactQuote}"
              </p>
            </div>

            <div className="text-xs space-y-1.5 text-slate-600">
              {selectedStatement.dateText && (
                <p>
                  <strong>Date:</strong> {selectedStatement.dateText}
                </p>
              )}
              {selectedStatement.certaintyText && (
                <p>
                  <strong>Clinical Framing:</strong> {selectedStatement.certaintyText}
                </p>
              )}
              {selectedStatement.patientCorrection && (
                <p className="text-amber-900 bg-amber-50 p-2 rounded">
                  <strong>Patient Clarification (Authored by patient):</strong> {selectedStatement.patientCorrection}
                </p>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedStatement(null)}
                className="px-4 py-1.5 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer navigation */}
      <div className="flex justify-between items-center pt-4 border-t border-slate-200">
        <button
          type="button"
          onClick={onBackToReview}
          className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
        >
          Back to Evidence
        </button>
        <button
          type="button"
          onClick={onProceedToQuestions}
          className="inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs cursor-pointer"
        >
          <span>Continue to Clinician Questions</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
      {/* Jargon Buster Medical Glossary Modal */}
      <MedicalGlossaryModal
        isOpen={isGlossaryOpen}
        onClose={() => setIsGlossaryOpen(false)}
      />
    </div>
  );
};
