import React, { useState } from 'react';
import {
  Comparison,
  Statement,
} from '../ai/schemas';
import {
  ArrowRight,
  ArrowLeft,
  HelpCircle,
  FileCheck,
  Edit2,
  Check,
} from 'lucide-react';

interface QuestionItem {
  id: string;
  comparisonId: string;
  topic: string;
  question: string;
  selected: boolean;
  statementIds: string[];
}

interface ClinicianQuestionsScreenProps {
  comparisons: Comparison[];
  statements: Statement[];
  onProceedToSheet: (selectedQuestions: { topic: string; question: string; statementIds: string[] }[]) => void;
  onBackToCompare: () => void;
}

export const ClinicianQuestionsScreen: React.FC<ClinicianQuestionsScreenProps> = ({
  comparisons,
  statements,
  onProceedToSheet,
  onBackToCompare,
}) => {
  const statementMap = new Map<string, Statement>(
    statements.map((s) => [s.id, s])
  );

  // Filter out user-rejected comparisons and clinician identity/heading questions
  const eligibleComparisons = comparisons.filter(
    (c) =>
      !c.userRejected &&
      Boolean(c.clinicianQuestion && c.clinicianQuestion.trim().length > 0) &&
      !/(dr\.|doctor|m\.d\.|facc|physician|credentials|title|heading)/i.test(c.topic)
  );

  const [questions, setQuestions] = useState<QuestionItem[]>(() =>
    eligibleComparisons.map((c, idx) => ({
      id: `q-${idx + 1}`,
      comparisonId: c.id,
      topic: c.topic,
      question: c.clinicianQuestion,
      selected: idx < 5, // Default to 3–5 editable clinician questions
      statementIds: c.statementIds,
    }))
  );

  // Sync questions when comparisons change (e.g. if user rejected a pairing)
  React.useEffect(() => {
    setQuestions((prev) => {
      const existingMap = new Map(prev.map((q) => [q.comparisonId, q]));
      return eligibleComparisons.map((c, idx) => {
        const existing = existingMap.get(c.id);
        if (existing) {
          return existing;
        }
        return {
          id: `q-${idx + 1}`,
          comparisonId: c.id,
          topic: c.topic,
          question: c.clinicianQuestion,
          selected: idx < 5,
          statementIds: c.statementIds,
        };
      });
    });
  }, [comparisons]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const toggleSelect = (id: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, selected: !q.selected } : q))
    );
  };

  const startEdit = (q: QuestionItem) => {
    setEditingId(q.id);
    setEditText(q.question);
  };

  const saveEdit = (id: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, question: editText.trim() } : q))
    );
    setEditingId(null);
  };

  const selectedCount = questions.filter((q) => q.selected).length;

  const handleFinish = () => {
    const selected = questions
      .filter((q) => q.selected)
      .map((q) => ({
        topic: q.topic,
        question: q.question,
        statementIds: q.statementIds,
      }));
    onProceedToSheet(selected);
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Screen Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Step 4: Prepare Clinician Questions
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Neutral, respectful questions designed to help clarify documented differences with your physician.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onBackToCompare}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Comparison</span>
          </button>
          <button
            type="button"
            disabled={selectedCount === 0}
            onClick={handleFinish}
            className={`inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-semibold shadow-xs transition-colors ${
              selectedCount > 0
                ? 'bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <FileCheck className="w-4 h-4" />
            <span>Finalize Discussion Sheet ({selectedCount})</span>
          </button>
        </div>
      </div>

      {/* Boundary Reminder */}
      <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg text-xs text-teal-900 flex items-start space-x-2">
        <HelpCircle className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          These questions seek clarification regarding documented medical notes. They do not challenge clinical authority, recommend specific medication changes, or declare one physician right or wrong.
        </p>
      </div>

      {/* Questions List */}
      <div className="space-y-4">
        {questions.map((q) => {
          const isEditing = editingId === q.id;
          const citedStatements = q.statementIds
            .map((sid) => statementMap.get(sid))
            .filter((s): s is Statement => Boolean(s));

          return (
            <div
              key={q.id}
              className={`p-5 rounded-xl border transition-all ${
                q.selected
                  ? 'bg-white border-indigo-200 shadow-xs'
                  : 'bg-slate-50 border-slate-200 opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start space-x-3 flex-1">
                  <input
                    type="checkbox"
                    checked={q.selected}
                    onChange={() => toggleSelect(q.id)}
                    className="w-4 h-4 mt-1 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                  />
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-slate-900">
                        {q.topic}
                      </span>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          rows={3}
                          className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:border-indigo-500"
                        />
                        <div className="flex justify-end space-x-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-2.5 py-1 text-xs rounded bg-slate-100 text-slate-700 hover:bg-slate-200"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => saveEdit(q.id)}
                            className="inline-flex items-center space-x-1 px-3 py-1 text-xs rounded bg-indigo-600 text-white hover:bg-indigo-700"
                          >
                            <Check className="w-3 h-3" />
                            <span>Save Question</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm font-medium text-slate-800 leading-relaxed">
                        "{q.question}"
                      </p>
                    )}

                    {/* Linked Statement Excerpts */}
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                      <span className="text-[11px] font-medium text-slate-400">
                        Based on evidence:
                      </span>
                      {citedStatements.map((s) => (
                        <span
                          key={s.id}
                          className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                            s.noteId === 'A'
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              : 'bg-teal-50 text-teal-700 border border-teal-200'
                          }`}
                          title={`"${s.exactQuote}"`}
                        >
                          Note {s.noteId} ({s.id})
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => startEdit(q)}
                    className="p-1.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors shrink-0"
                    title="Edit question text"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Sticky Action Bar */}
      <div className="flex justify-between items-center pt-4 border-t border-slate-200">
        <button
          type="button"
          onClick={onBackToCompare}
          className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
        >
          Back to Comparison
        </button>
        <button
          type="button"
          disabled={selectedCount === 0}
          onClick={handleFinish}
          className={`inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold shadow-xs transition-colors ${
            selectedCount > 0
              ? 'bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          <span>View Discussion Sheet</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
