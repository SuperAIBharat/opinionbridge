import React, { useState, useMemo } from 'react';
import {
  Pill,
  DollarSign,
  TrendingDown,
  ShieldCheck,
  FlaskConical,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { ALLOPATHIC_MEDICATIONS } from '../data/medicationKnowledgeGraph';
import { Statement } from '../ai/schemas';

interface PharmacologyTransparencyCardProps {
  statements: Statement[];
  compact?: boolean;
}

export const PharmacologyTransparencyCard: React.FC<PharmacologyTransparencyCardProps> = ({
  statements,
  compact = false,
}) => {
  const [expandedMedId, setExpandedMedId] = useState<string | null>(null);
  const [showProcedureChecklist, setShowProcedureChecklist] = useState(!compact);

  // Detect which medications from the knowledge graph appear in the extracted statements
  const detectedMedications = useMemo(() => {
    const combinedText = statements
      .map((s) => `${s.topic} ${s.exactQuote}`)
      .join(' ')
      .toLowerCase();

    if (!combinedText.trim()) return [];

    return ALLOPATHIC_MEDICATIONS.filter((med) => {
      const matchGeneric = combinedText.includes(med.genericName.toLowerCase());
      const matchId = combinedText.includes(med.id.toLowerCase());
      const matchBrand = med.brandNames.some((b) => combinedText.includes(b.toLowerCase()));
      const matchAlias = med.aliases.some((a) => combinedText.includes(a.toLowerCase()));
      return matchGeneric || matchId || matchBrand || matchAlias;
    });
  }, [statements]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden text-slate-800 transition-all">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-teal-50 to-indigo-50/60 p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center space-x-3">
          <div className="p-2 bg-teal-600 text-white rounded-lg shadow-2xs shrink-0">
            <Pill className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                Pharmacology & Cost Transparency Guide
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 border border-teal-200">
                Phase 2
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Verified bioequivalence, retail pharmacy price variation benchmarks, and hospital billing safeguards.
            </p>
          </div>
        </div>

        {detectedMedications.length > 0 && (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-white border border-teal-200 text-teal-900 shadow-2xs self-start sm:self-auto">
            {detectedMedications.length} Identified in Notes
          </span>
        )}
      </div>

      <div className="p-4 sm:p-5 space-y-5">
        {/* SECTION 1: DETECTED MEDICATIONS OR SUMMARY */}
        {detectedMedications.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <FlaskConical className="w-4 h-4 text-teal-600" />
                <span>Detected Medications: Bioequivalence & Pricing Transparency</span>
              </h4>
              <span className="text-[11px] text-slate-500 hidden sm:inline">
                Tap card to explore brand alternatives & monitoring labs
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {detectedMedications.map((med) => {
                const isExpanded = expandedMedId === med.id;
                return (
                  <div
                    key={med.id}
                    className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/70 hover:bg-slate-50 transition-colors space-y-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <span className="font-bold text-slate-900 text-sm">
                            {med.genericName}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded-sm bg-teal-100/80 text-teal-800 font-semibold border border-teal-200">
                            Generic Active Molecule
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Class: <strong className="text-slate-700">{med.drugClass}</strong> ({med.category})
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedMedId(isExpanded ? null : med.id)}
                        className="p-1 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition-colors cursor-pointer"
                        title={isExpanded ? 'Collapse details' : 'Expand pharmacology details'}
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* Generic Bioequivalence Callout (Pain Point #8) */}
                    <div className="bg-white p-2.5 rounded-md border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-600 font-medium">Prescribed / Commercial Brands:</span>
                        <span className="font-semibold text-slate-900">{med.brandNames.join(', ')}</span>
                      </div>
                      <p className="text-[11px] text-teal-900 bg-teal-50/60 p-1.5 rounded border border-teal-100/60 leading-relaxed">
                        ✓ <strong>100% Bioequivalent</strong>: Certified generic {med.genericName} provides identical active ingredient, absorption, and clinical outcome as high-cost brand names.
                      </p>
                    </div>

                    {/* Pharmacy Price Variation Alert (Pain Point #1) */}
                    <div className="flex items-start space-x-2 p-2 bg-amber-50/80 rounded-md border border-amber-200/70 text-[11px] text-amber-950">
                      <TrendingDown className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-amber-900">Pharmacy Price Disparity:</span>{' '}
                        Retail pharmacies exhibit 30%–50% price variations for this molecule. Inquiring for the generic equivalent typically saves 50%–75% in out-of-pocket prescription expenses.
                      </div>
                    </div>

                    {/* Expandable Deep Pharmacology & Monitoring Labs */}
                    {isExpanded && (
                      <div className="pt-2 border-t border-slate-200 space-y-2 text-[11px] text-slate-700">
                        <div>
                          <span className="font-semibold text-slate-900">Required Monitoring Labs:</span>
                          <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-slate-600">
                            {med.keyMonitoringLabs.map((lab, i) => (
                              <li key={i}>{lab}</li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <span className="font-semibold text-slate-900">Suggested Question for Your Clinician:</span>
                          <p className="italic text-slate-800 bg-slate-100 p-2 rounded mt-0.5 border border-slate-200">
                            "{med.suggestedDoctorQuestions[0] || `Doctor, is the generic formulation of ${med.genericName} suitable for my regimen?`}"
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* General Generic Equivalence & Price Benchmark Notice when no specific med is detected */
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-2">
            <div className="flex items-center space-x-2 text-slate-900 font-bold">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              <span>Generic Bioequivalence & Price Protection Standard</span>
            </div>
            <p className="text-slate-600 leading-relaxed text-[11px]">
              Brand-name pharmaceuticals frequently cost 2x to 5x more than generic equivalents despite identical active ingredients and stringent regulatory bioequivalence testing. For any prescription in your consultation notes, you have the right to request the generic active pharmaceutical ingredient (API).
            </p>
          </div>
        )}

        {/* SECTION 2: HOSPITAL & PROCEDURE BILLING TRANSPARENCY CHECKLIST (Pain Point #9) */}
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setShowProcedureChecklist(!showProcedureChecklist)}
            className="w-full p-3 bg-slate-50 hover:bg-slate-100 transition-colors flex items-center justify-between text-left text-xs font-bold text-slate-900 cursor-pointer"
          >
            <div className="flex items-center space-x-2">
              <DollarSign className="w-4 h-4 text-indigo-600" />
              <span>Hospital Procedure & Surgery Pricing Transparency Checklist (Pain Point #9 Safeguard)</span>
            </div>
            {showProcedureChecklist ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
          </button>

          {showProcedureChecklist && (
            <div className="p-3.5 sm:p-4 bg-white text-xs space-y-3 border-t border-slate-200">
              <p className="text-slate-600 text-[11px] leading-relaxed">
                Hospital admissions and surgical procedures often hide significant variable markups (consumables, room rent thresholds, doctor fees). Ask these standard questions before scheduling any procedure:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 space-y-1">
                  <span className="font-semibold text-slate-900">1. Package vs. Itemized Estimate:</span>
                  <p className="text-slate-600">"Is this procedure covered by a fixed package rate, or will consumables, surgical gloves, and medications be billed separately?"</p>
                </div>

                <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 space-y-1">
                  <span className="font-semibold text-slate-900">2. Room Category Surcharges:</span>
                  <p className="text-slate-600">"Does choosing a private or deluxe room increase the professional fees of the surgeon and anesthesiologist proportionally?"</p>
                </div>

                <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 space-y-1">
                  <span className="font-semibold text-slate-900">3. Implants & Stents Pricing:</span>
                  <p className="text-slate-600">"Will surgical implants (e.g. stents, meshes, pacemakers) be charged at capped ceiling prices with verified invoice receipts?"</p>
                </div>

                <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 space-y-1">
                  <span className="font-semibold text-slate-900">4. Emergency Buffer & Post-Op Care:</span>
                  <p className="text-slate-600">"What is the daily ICU bed charge if post-operative observation is required, and does the estimate include mandatory follow-up visits?"</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
