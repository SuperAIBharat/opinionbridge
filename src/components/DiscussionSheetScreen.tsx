import React, { useState, useRef } from 'react';
import {
  Comparison,
  Statement,
  InferenceSource,
} from '../ai/schemas';
import {
  Printer,
  RotateCcw,
  AlertTriangle,
  Calendar,
  ArrowLeft,
  FileText,
  ShieldCheck,
  Volume2,
  VolumeX,
  BookOpen,
  Clock,
  Globe,
} from 'lucide-react';
import { MedicalGlossaryModal } from './MedicalGlossaryModal';
import { PharmacologyTransparencyCard } from './PharmacologyTransparencyCard';

interface DiscussionSheetScreenProps {
  comparisons: Comparison[];
  statements: Statement[];
  questions: { topic: string; question: string; statementIds?: string[] }[];
  dateA?: string;
  dateB?: string;
  extractionSourceA?: InferenceSource;
  extractionSourceB?: InferenceSource;
  comparisonSource?: InferenceSource;
  onBackToQuestions: () => void;
  onClearData: () => void;
}

export const DiscussionSheetScreen: React.FC<DiscussionSheetScreenProps> = ({
  comparisons,
  statements,
  questions,
  dateA,
  dateB,
  extractionSourceA = 'on_device',
  extractionSourceB = 'on_device',
  comparisonSource = 'on_device',
  onBackToQuestions,
  onClearData,
}) => {
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioLanguage, setAudioLanguage] = useState<string>('en-IN');
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const statementMap = new Map<string, Statement>(
    statements.map((s) => [s.id, s])
  );

  const handlePrint = () => {
    window.print();
  };

  const getSourceLabel = (src: InferenceSource) => {
    if (src === 'on_device') return 'On-Device (Gemini Nano)';
    if (src === 'cloud') return 'Cloud (Firebase AI Logic)';
    return 'Example walkthrough — no live inference';
  };

  // Honest overall session label
  const hasCloudStep =
    extractionSourceA === 'cloud' ||
    extractionSourceB === 'cloud' ||
    comparisonSource === 'cloud';

  const hasMockStep =
    extractionSourceA === 'simulated_dev_mock' ||
    extractionSourceB === 'simulated_dev_mock' ||
    comparisonSource === 'simulated_dev_mock';

  const overallSessionLabel = hasCloudStep
    ? 'Hybrid Fallback (1+ steps executed via consented Cloud AI)'
    : hasMockStep
    ? 'Example walkthrough — no live inference'
    : 'Strictly On-Device (Chrome Gemini Nano — Zero Cloud Transmission of Notes)';

  // Vernacular Audio Summary Handler (Spoken by Jarvis)
  const handlePlayAudioSummary = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      alert('Speech Synthesis is not supported in this browser. Please use Chrome.');
      return;
    }

    if (isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
      return;
    }

    window.speechSynthesis.cancel();

    const consistentCount = comparisons.filter((c) => c.relation === 'appears_consistent').length;
    const differenceCount = comparisons.filter((c) => c.relation === 'explicit_difference').length;

    let summaryText = '';
    if (audioLanguage.startsWith('hi')) {
      summaryText = `ओपिनियनब्रिज परामर्श सारांश। हमने डॉक्टर ए और डॉक्टर बी के क्लिनिकल नोट्स की तुलना की है। ${consistentCount} बिंदु दोनों नोट्स में एक समान हैं, और ${differenceCount} मुख्य अंतर पाए गए हैं। आपके डॉक्टर से पूछने के लिए मुख्य प्रश्न हैं: ${questions.slice(0, 3).map((q, idx) => `प्रश्न ${idx + 1}: ${q.question}`).join('. ')}। कृपया सभी चिकित्सा निर्णयों के लिए अपने डॉक्टर से परामर्श अवश्य लें।`;
    } else if (audioLanguage.startsWith('bn')) {
      summaryText = `ওপিনিয়নব্রিজ কনসালটেশন সামারি। আমরা ডক্টর এ এবং ডক্টর বি এর নোট তুলনা করেছি। ${consistentCount}টি বিষয় উভয় নোটে সামঞ্জস্যপূর্ণ, এবং ${differenceCount}টি পার্থক্য লক্ষ্য করা গেছে। ডাক্তারের সাথে আলোচনার জন্য প্রধান প্রশ্নগুলি হলো: ${questions.slice(0, 3).map((q, idx) => `প্রশ্ন ${idx + 1}: ${q.question}`).join('. ')}। যেকোনো চিকিৎসার সিদ্ধান্তের জন্য আপনার ডাক্তারের পরামর্শ নিন।`;
    } else {
      summaryText = `OpinionBridge consultation summary. We compared consultation notes from Doctor A and Doctor B. There are ${consistentCount} points that appear consistent, and ${differenceCount} documented differences. The top questions to discuss with your clinician are: ${questions.slice(0, 3).map((q, idx) => `Question ${idx + 1}: ${q.question}`).join('. ')}. Remember to consult your clinician for all medical advice and decisions.`;
    }

    const utterance = new SpeechSynthesisUtterance(summaryText);
    utterance.lang = audioLanguage;
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    utterance.onend = () => {
      setIsPlayingAudio(false);
    };

    utterance.onerror = () => {
      setIsPlayingAudio(false);
    };

    utteranceRef.current = utterance;
    setIsPlayingAudio(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleStopAudio = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
  };

  const activeComparisons = comparisons.filter((c) => !c.userRejected);
  const consistentComparisons = activeComparisons.filter(
    (c) => c.relation === 'consistent_across_notes' || c.relation === 'appears_consistent'
  );
  const changeOverTimeComparisons = activeComparisons.filter(
    (c) => c.relation === 'change_over_time'
  );
  const differenceComparisons = activeComparisons.filter(
    (c) => c.relation === 'explicit_difference'
  );
  const singleNoteComparisons = activeComparisons.filter(
    (c) => c.relation === 'documented_in_one_note_only' || c.relation === 'mentioned_in_one_note'
  );
  const insufficientEvidenceComparisons = activeComparisons.filter(
    (c) => c.relation === 'insufficient_reviewed_evidence' || c.relation === 'insufficient_context'
  );

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Action Header - Hidden on Print */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Step 5: Clinical Discussion Sheet
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Print, listen, or review this structured worksheet to guide your upcoming doctor's appointment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Medical Glossary Button ("Jargon Buster") */}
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
            onClick={onBackToQuestions}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Edit Questions</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Sheet</span>
          </button>

          <button
            type="button"
            onClick={onClearData}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Start Over</span>
          </button>
        </div>
      </div>

      {/* 1-Click Vernacular Audio Summary Player Bar (No-Print) */}
      <div className="bg-gradient-to-r from-indigo-900 to-indigo-800 text-white p-4 rounded-2xl shadow-md no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
            <Volume2 className="w-5 h-5 text-indigo-200" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-bold text-sm text-white">
                Note Guide Audio Briefing
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-500/40 text-indigo-100">
                Patient-Friendly
              </span>
            </div>
            <p className="text-[11px] text-indigo-200 mt-0.5">
              Listen to a 45-second spoken audio summary of key points and doctor questions.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Dialect Selector */}
          <div className="flex items-center space-x-1 bg-white/10 px-2 py-1 rounded-lg text-white border border-white/20">
            <Globe className="w-3.5 h-3.5 text-indigo-200" />
            <select
              value={audioLanguage}
              onChange={(e) => {
                handleStopAudio();
                setAudioLanguage(e.target.value);
              }}
              className="bg-transparent text-[11px] text-white font-medium focus:outline-hidden cursor-pointer"
            >
              <option value="en-IN" className="text-slate-900">English (India)</option>
              <option value="en-US" className="text-slate-900">English (US)</option>
              <option value="hi-IN" className="text-slate-900">Hindi (हिंदी)</option>
              <option value="bn-IN" className="text-slate-900">Bengali (বাংলা)</option>
              <option value="ta-IN" className="text-slate-900">Tamil (தமிழ்)</option>
              <option value="te-IN" className="text-slate-900">Telugu (తెలుగు)</option>
              <option value="mr-IN" className="text-slate-900">Marathi (मराठी)</option>
            </select>
          </div>

          {isPlayingAudio ? (
            <button
              type="button"
              onClick={handleStopAudio}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              <VolumeX className="w-3.5 h-3.5 animate-pulse" />
              <span>Stop Audio</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePlayAudioSummary}
              className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs transition-colors cursor-pointer shadow-xs"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Listen to Summary</span>
            </button>
          )}
        </div>
      </div>

      {/* Printable Sheet Container */}
      <div className="bg-white rounded-xl border border-slate-300 shadow-sm p-8 space-y-6 print:border-none print:shadow-none print:p-0">
        {/* Document Header */}
        <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-2xl text-slate-900 tracking-tight">
                OpinionBridge
              </span>
              <span className="text-xs px-2 py-0.5 rounded-sm bg-slate-200 text-slate-800 font-semibold uppercase tracking-wider">
                Consultation Discussion Sheet
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Prepared for Patient & Clinician Collaborative Review
            </p>
          </div>

          <div className="text-xs text-slate-500 space-y-0.5 text-right">
            <div>
              Generated:{' '}
              <span className="font-medium text-slate-700">
                {new Date().toLocaleDateString()}
              </span>
            </div>
            {(dateA || dateB) && (
              <div className="flex items-center gap-2 justify-end">
                <Calendar className="w-3 h-3 text-slate-400" />
                <span>Note A: {dateA || 'N/A'}</span>
                <span>•</span>
                <span>Note B: {dateB || 'N/A'}</span>
              </div>
            )}
          </div>
        </div>

        {/* Prominent Clinical Disclaimer & Incomplete Information Notice */}
        <div className="p-4 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-1.5">
          <div className="flex items-center space-x-2 font-bold text-amber-900 uppercase tracking-wide text-[11px]">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Important Clinical Notice & Incomplete-Information Disclosure</span>
          </div>
          <p className="leading-relaxed">
            This worksheet was prepared by the patient using OpinionBridge to organize documented clinical excerpts. It is <strong>not a medical record, diagnostic evaluation, treatment recommendation, or clinical ranking of healthcare providers</strong>. Differences in notes may reflect the passage of time, intervening clinical treatments, differing subspecialty focus, or incomplete documentation. Consult your clinician for all medical advice and decisions.
          </p>
        </div>

        {/* Visual Care Journey & Treatment Timeline */}
        <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <div className="flex items-center space-x-2 text-slate-900 font-bold text-xs">
              <Clock className="w-4 h-4 text-indigo-600" />
              <span className="uppercase tracking-wider">Visual Care Journey & Treatment Timeline</span>
            </div>
            <button
              type="button"
              onClick={() => setIsGlossaryOpen(true)}
              className="text-[11px] text-teal-700 hover:text-teal-900 font-semibold flex items-center gap-1 no-print cursor-pointer"
            >
              <BookOpen className="w-3 h-3" />
              <span>Define Medical Terms</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center text-xs">
            {/* Stage 1: Consultation Note A */}
            <div className="bg-white p-3.5 rounded-lg border border-indigo-200 shadow-2xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-indigo-100 text-indigo-800">
                  First Opinion (Note A)
                </span>
                <span className="text-[11px] text-slate-500 font-mono">{dateA || 'Initial Visit'}</span>
              </div>
              <p className="font-semibold text-slate-800 text-[11px]">
                Primary Clinician Assessment
              </p>
              <div className="text-[11px] text-slate-600 space-y-0.5">
                <p>• {statements.filter((s) => s.noteId === 'A').length} statements documented</p>
                <p>• Initial medication & diagnostic baseline</p>
              </div>
            </div>

            {/* Connecting Journey Arrow */}
            <div className="flex flex-col items-center justify-center text-center p-2 space-y-1">
              <div className="w-full flex items-center justify-center">
                <div className="h-0.5 flex-1 bg-slate-300" />
                <div className="px-2.5 py-1 rounded-full bg-slate-200 text-slate-700 font-bold text-[10px] tracking-wide shrink-0">
                  Intervening Care
                </div>
                <div className="h-0.5 flex-1 bg-slate-300" />
              </div>
              <span className="text-[10px] text-slate-500">
                {differenceComparisons.length} documented differences to clarify
              </span>
            </div>

            {/* Stage 2: Consultation Note B */}
            <div className="bg-white p-3.5 rounded-lg border border-teal-200 shadow-2xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-teal-100 text-teal-800">
                  Second Opinion (Note B)
                </span>
                <span className="text-[11px] text-slate-500 font-mono">{dateB || 'Follow-up'}</span>
              </div>
              <p className="font-semibold text-slate-800 text-[11px]">
                Second Opinion Evaluation
              </p>
              <div className="text-[11px] text-slate-600 space-y-0.5">
                <p>• {statements.filter((s) => s.noteId === 'B').length} statements documented</p>
                <p>• Revised plan or subspecialty recommendations</p>
              </div>
            </div>
          </div>

          {/* Quick Relationship Summary Badges */}
          <div className="pt-2 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="font-semibold text-slate-700">Evidence Highlights:</span>
            <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-800 font-medium border border-teal-200">
              ✓ {consistentComparisons.length} Consistent Across Notes
            </span>
            {changeOverTimeComparisons.length > 0 && (
              <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-900 font-medium border border-blue-200">
                🕒 {changeOverTimeComparisons.length} Change Over Time
              </span>
            )}
            <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 font-medium border border-indigo-200">
              ⚡ {differenceComparisons.length} Explicit Differences
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium border border-slate-200">
              ℹ {singleNoteComparisons.length} Single-Note Mentions
            </span>
            {insufficientEvidenceComparisons.length > 0 && (
              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-medium border border-amber-200">
                ⚠ {insufficientEvidenceComparisons.length} Insufficient Reviewed Evidence
              </span>
            )}
          </div>
        </div>

        {/* Honesty & Accuracy Standard Statement */}
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 text-xs flex items-start space-x-2.5">
          <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed italic">
            Displayed quotations and source references pass automated checks. Patients review the evidence, and the app abstains when the notes do not support a comparison.
          </p>
        </div>

        {/* Section 1: Prepared Clinician Questions */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-200 pb-2">
            <FileText className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              1. Questions for Discussion with Clinician ({questions.length})
            </h3>
          </div>

          <div className="space-y-3">
            {questions.map((q, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">
                    Question {idx + 1}: {q.topic}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-800 leading-snug">
                  "{q.question}"
                </p>
                <div className="text-[11px] text-slate-500 pt-1 flex flex-wrap gap-2">
                  <span>Based on:</span>
                  {(q.statementIds || []).length > 0 ? (
                    (q.statementIds || []).map((sid) => {
                      const stmt = statementMap.get(sid);
                      return stmt ? (
                        <span key={sid} className="italic text-slate-600">
                          Note {stmt.noteId}: "{stmt.exactQuote}"
                        </span>
                      ) : null;
                    })
                  ) : (
                    <span className="italic text-slate-600">
                      Documented clinical differences & consultation timeline
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 2: Side-by-Side Documented Comparison Summary */}
        <div className="space-y-4 pt-4">
          <div className="flex items-center space-x-2 border-b border-slate-200 pb-2">
            <FileText className="w-4 h-4 text-teal-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              2. Documented Evidence Comparison Summary
            </h3>
          </div>

          <div className="space-y-4">
            {activeComparisons.map((c, idx) => {
              const citedStmts = c.statementIds
                .map((sid) => statementMap.get(sid))
                .filter((s): s is Statement => Boolean(s));

              return (
                <div
                  key={c.id}
                  className="p-3.5 rounded-lg border border-slate-200 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      {idx + 1}. {c.topic}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                      {c.relation === 'consistent_across_notes' || c.relation === 'appears_consistent'
                        ? 'Consistent Across Notes'
                        : c.relation === 'change_over_time'
                        ? 'Change Over Time'
                        : c.relation === 'explicit_difference'
                        ? 'Explicit Difference'
                        : c.relation === 'documented_in_one_note_only' || c.relation === 'mentioned_in_one_note'
                        ? 'Documented in One Note Only'
                        : 'Insufficient Reviewed Evidence'}
                    </span>
                  </div>

                  <p className="text-slate-700 leading-relaxed">
                    {c.plainLanguageSummary}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 text-[11px]">
                    {citedStmts.map((s) => (
                      <div
                        key={s.id}
                        className={`p-2 rounded border ${
                          s.noteId === 'A'
                            ? 'bg-indigo-50/50 border-indigo-200 text-indigo-950'
                            : 'bg-teal-50/50 border-teal-200 text-teal-950'
                        }`}
                      >
                        <span className="font-bold block">
                          Note {s.noteId} Excerpt:
                        </span>
                        <span className="italic font-serif">"{s.exactQuote}"</span>
                        {s.patientCorrection && (
                          <div className="mt-1 pt-1 border-t border-amber-200 text-amber-900 text-[10px]">
                            Patient clarification: {s.patientCorrection}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {c.caveat && (
                    <p className="text-[10px] text-slate-500 italic pt-1">
                      Context note: {c.caveat}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 3: Pharmacology & Cost Transparency Guide (Phase 2) */}
        <div className="space-y-4 pt-4">
          <PharmacologyTransparencyCard statements={statements} compact={false} />
        </div>

        {/* Section 4: Honest Per-Step Technical Provenance Audit Footer */}
        <div className="pt-6 border-t-2 border-slate-200 text-xs text-slate-600 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
            <div>
              <span className="font-bold text-slate-900 block text-xs">
                Inference Provenance Audit:
              </span>
              <span className="text-[11px] text-slate-600">
                {overallSessionLabel}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <div>
                <span className="text-slate-500">Note A Extraction:</span>{' '}
                <strong className={extractionSourceA === 'on_device' ? 'text-teal-700' : 'text-indigo-700'}>
                  {getSourceLabel(extractionSourceA)}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Note B Extraction:</span>{' '}
                <strong className={extractionSourceB === 'on_device' ? 'text-teal-700' : 'text-indigo-700'}>
                  {getSourceLabel(extractionSourceB)}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Comparison & Questions:</span>{' '}
                <strong className={comparisonSource === 'on_device' ? 'text-teal-700' : 'text-indigo-700'}>
                  {getSourceLabel(comparisonSource)}
                </strong>
              </div>
            </div>
          </div>

          <div className="text-center text-[10px] text-slate-400">
            Generated client-side by OpinionBridge • In-memory processing • No consultation notes stored in database or transmitted without consent
          </div>
        </div>
      </div>

      {/* Jargon Buster Medical Glossary Modal */}
      <MedicalGlossaryModal
        isOpen={isGlossaryOpen}
        onClose={() => setIsGlossaryOpen(false)}
      />
    </div>
  );
};
