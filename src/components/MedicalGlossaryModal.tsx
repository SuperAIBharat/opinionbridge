import React, { useState } from 'react';
import { BookOpen, Search, X, HelpCircle } from 'lucide-react';
import { MEDICAL_GLOSSARY, GlossaryTerm } from '../data/medicalGlossary';

interface MedicalGlossaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSearch?: string;
}

export const MedicalGlossaryModal: React.FC<MedicalGlossaryModalProps> = ({
  isOpen,
  onClose,
  initialSearch = '',
}) => {
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedTerm, setSelectedTerm] = useState<GlossaryTerm | null>(null);

  if (!isOpen) return null;

  const categories = ['All', 'Cardiology', 'Medications', 'Symptoms', 'General Clinical'];

  const filteredTerms = MEDICAL_GLOSSARY.filter((t) => {
    const matchesCategory = selectedCategory === 'All' || t.category === selectedCategory;
    const matchesSearch =
      t.term.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.simpleDefinition.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.aliases?.some((a) => a.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-teal-700" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Plain-Language Medical Glossary ("Jargon Buster")
              </h3>
              <p className="text-xs text-slate-500">
                Simple, non-technical explanations for common clinical terms found in consultation notes.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar & Categories */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search medical terms (e.g. Ejection Fraction, Lisinopril, Diaphoresis)..."
              className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 focus:outline-hidden focus:bg-white focus:border-teal-500"
            />
          </div>

          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-teal-600 text-white font-semibold shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Term List & Detail Panel */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 overflow-hidden min-h-[320px]">
          {/* Terms Grid */}
          <div className="overflow-y-auto space-y-2 pr-1">
            {filteredTerms.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                No matching medical terms found.
              </div>
            ) : (
              filteredTerms.map((t) => (
                <div
                  key={t.term}
                  onClick={() => setSelectedTerm(t)}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    selectedTerm?.term === t.term
                      ? 'border-teal-500 bg-teal-50/70 shadow-xs ring-1 ring-teal-400'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-xs">{t.term}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-slate-200 text-slate-700">
                      {t.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">
                    {t.simpleDefinition}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Term Detail View */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between overflow-y-auto">
            {selectedTerm ? (
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-teal-800 bg-teal-100 px-2 py-0.5 rounded">
                    {selectedTerm.category}
                  </span>
                  <h4 className="font-bold text-slate-900 text-base mt-1">
                    {selectedTerm.term}
                  </h4>
                  {selectedTerm.aliases && (
                    <p className="text-[11px] text-slate-500 italic mt-0.5">
                      Also known as: {selectedTerm.aliases.join(', ')}
                    </p>
                  )}
                </div>

                <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-1">
                  <span className="font-bold text-slate-800 text-[11px] block">
                    What this actually means:
                  </span>
                  <p className="text-slate-700 text-xs leading-relaxed">
                    {selectedTerm.simpleDefinition}
                  </p>
                </div>

                <div className="p-3 bg-indigo-50/70 rounded-lg border border-indigo-200 space-y-1">
                  <div className="flex items-center space-x-1.5 text-indigo-900 font-bold text-[11px]">
                    <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Helpful Question for Your Doctor:</span>
                  </div>
                  <p className="text-indigo-950 text-xs italic leading-relaxed">
                    {selectedTerm.doctorTip}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-400 space-y-2">
                <BookOpen className="w-8 h-8 text-slate-300" />
                <p className="text-xs">
                  Click any medical term on the left to see its plain-language explanation and suggested doctor questions.
                </p>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 text-[11px] text-slate-400 text-center">
              * Non-prescriptive informational dictionary to empower doctor-patient conversations.
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-500 text-[11px]">
            {filteredTerms.length} terms available
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white font-medium text-xs hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Close Glossary
          </button>
        </div>
      </div>
    </div>
  );
};
