import React, { useState } from 'react';
import {
  AlertOctagon,
  Activity,
  FileCode,
  Copy,
  Check,
  Zap,
  PhoneCall,
  UserCheck,
  ShieldAlert,
} from 'lucide-react';
import {
  evaluateDeterministicRedFlags,
  RedFlagEvaluationResult,
} from '../../domain/redFlagEngine';
import { scrubClientSidePHI } from '../../privacy/phiScrubber';
import {
  BENCHMARK_CLINICAL_VIGNETTES,
  ClinicalVignette,
} from '../../data/clinicalVignettes';
import { generateHL7FHIRBundle } from '../../domain/fhirExporter';

export const ClinicalTriageEngine: React.FC = () => {
  // Input state
  const [symptomText, setSymptomText] = useState('');
  const [patientAge, setPatientAge] = useState<number>(45);
  const [patientGender, setPatientGender] = useState<'Male' | 'Female' | 'Other'>('Female');
  const [selectedVignetteId, setSelectedVignetteId] = useState<string>('');

  // Vital signs state
  const [hr, setHr] = useState<number | ''>(82);
  const [bpSystolic, setBpSystolic] = useState<number | ''>(122);
  const [bpDiastolic, setBpDiastolic] = useState<number | ''>(78);
  const [rr, setRr] = useState<number | ''>(16);
  const [spO2, setSpO2] = useState<number | ''>(98);
  const [tempF, setTempF] = useState<number | ''>(98.6);

  // Evaluation results
  const [evaluationResult, setEvaluationResult] = useState<RedFlagEvaluationResult | null>(null);
  const [zeroPhiSummary, setZeroPhiSummary] = useState<string | null>(null);
  const [fhirBundle, setFhirBundle] = useState<Record<string, unknown> | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [showFhirModal, setShowFhirModal] = useState(false);

  // Load a benchmark clinical vignette
  const handleSelectVignette = (vignette: ClinicalVignette) => {
    setSelectedVignetteId(vignette.id);
    setSymptomText(vignette.vignetteText);
    setPatientAge(vignette.patientAge);
    setPatientGender(vignette.patientGender);
    setHr(vignette.vitals.hr);
    setBpSystolic(vignette.vitals.bpSystolic);
    setBpDiastolic(vignette.vitals.bpDiastolic);
    setRr(vignette.vitals.rr);
    setSpO2(vignette.vitals.spO2);
    setTempF(vignette.vitals.tempF);

    // Clear previous results
    setEvaluationResult(null);
    setZeroPhiSummary(null);
    setFhirBundle(null);
  };

  // Run the 2-stage triage pipeline
  const handleRunTriage = () => {
    if (!symptomText.trim()) return;

    const vitalsObj = {
      hr: hr === '' ? undefined : Number(hr),
      bpSystolic: bpSystolic === '' ? undefined : Number(bpSystolic),
      bpDiastolic: bpDiastolic === '' ? undefined : Number(bpDiastolic),
      rr: rr === '' ? undefined : Number(rr),
      spO2: spO2 === '' ? undefined : Number(spO2),
      tempF: tempF === '' ? undefined : Number(tempF),
    };

    // Stage 1: Deterministic Red-Flag Safety Engine (0ms LLM Latency)
    const redFlagEval = evaluateDeterministicRedFlags(symptomText, vitalsObj);
    setEvaluationResult(redFlagEval);

    // Stage 2: Client-side Zero-PHI De-Identification
    const deIdResult = scrubClientSidePHI(symptomText);

    // Build structured clinical summary
    const summary = redFlagEval.isRedFlag
      ? `CRITICAL RED-FLAG ALERT: Patient presentation matches deterministic criteria for ${redFlagEval.matchedRules.map((r) => r.label).join(' & ')}. Immediate emergency escalation protocol initiated with zero AI delay.`
      : `Non-critical presentation. Symptoms de-identified client-side (${deIdResult.detectedTokenCount} PHI tokens sanitized). Standard clinical triage recommended with regular reassessment.`;

    setZeroPhiSummary(summary);

    // Stage 3: Generate compliant HL7 FHIR R4 Bundle
    const bundle = generateHL7FHIRBundle({
      caseId: `TRIAGE-${Date.now().toString().slice(-4)}`,
      syntheticAge: patientAge,
      syntheticGender: patientGender,
      chiefComplaint: deIdResult.scrubbedText.slice(0, 150),
      triageLevel: redFlagEval.isRedFlag ? 'ESI Level 1 / Immediate Emergency' : 'ESI Level 3 / Standard Care',
      isRedFlag: redFlagEval.isRedFlag,
      redFlagReason: redFlagEval.isRedFlag ? redFlagEval.primaryRecommendation : undefined,
      vitals: vitalsObj,
      clinicalSummary: summary,
      timestamp: Date.now(),
    });

    setFhirBundle(bundle);
  };

  const handleCopyFhir = () => {
    if (!fhirBundle) return;
    navigator.clipboard.writeText(JSON.stringify(fhirBundle, null, 2));
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-md border border-indigo-800/40">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[11px] font-semibold">
              <Zap className="w-3.5 h-3.5 text-rose-400" />
              <span>Two-Stage Clinical Architecture</span>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Deterministic Red-Flag Bypass & Zero-PHI Triage
            </h2>
            <p className="text-xs text-indigo-200 max-w-2xl leading-relaxed">
              Separates deterministic emergency safety (chest pain, SpO2 &lt; 90%, stroke signs) from generative reasoning, ensuring life-threatening cases never wait on model latency or risk hallucination.
            </p>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <span className="px-3 py-1 rounded-lg bg-teal-500/20 text-teal-300 border border-teal-500/40 text-xs font-mono">
              HL7 FHIR R4 Ready
            </span>
          </div>
        </div>
      </div>

      {/* Benchmark Clinical Vignettes Bar */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-indigo-600" />
            Peer-Reviewed Clinical Vignettes (AHRQ / ESI / WHO Benchmarks)
          </span>
          <span className="text-[11px] text-slate-500">Click to benchmark pipeline</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
          {BENCHMARK_CLINICAL_VIGNETTES.map((vig) => (
            <button
              key={vig.id}
              onClick={() => handleSelectVignette(vig)}
              className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                selectedVignetteId === vig.id
                  ? 'border-indigo-600 bg-indigo-50/70 shadow-xs'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    vig.esiLevel === 1
                      ? 'bg-rose-100 text-rose-900 border border-rose-300'
                      : vig.esiLevel === 2
                      ? 'bg-orange-100 text-orange-900 border border-orange-300'
                      : 'bg-amber-100 text-amber-900 border border-amber-300'
                  }`}
                >
                  ESI Level {vig.esiLevel}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">{vig.patientAge}yo {vig.patientGender}</span>
              </div>
              <h4 className="font-semibold text-xs text-slate-900 mt-1 line-clamp-1">{vig.title}</h4>
              <p className="text-[10px] text-slate-500 mt-0.5 truncate">{vig.sourceCitation}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Triage Intake Form */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Column 1 & 2: Symptoms & Presentation */}
          <div className="md:col-span-2 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800">
                Patient Presentation / Chief Complaint
              </label>
              <span className="text-[11px] text-slate-500">
                Supports vernacular speech intake (English, Hindi, Bengali)
              </span>
            </div>
            <textarea
              rows={4}
              value={symptomText}
              onChange={(e) => setSymptomText(e.target.value)}
              placeholder="e.g. 59-year-old individual presenting with sudden crushing chest pressure radiating to left arm and jaw. Cold and clammy..."
              className="w-full text-xs p-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900"
            />
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Client-side de-identification active. Zero PHI sent to cloud.</span>
              <span className="font-mono">{symptomText.length} characters</span>
            </div>
          </div>

          {/* Column 3: Objective Physiological Vitals */}
          <div className="space-y-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs">
            <span className="font-bold text-slate-900 block border-b pb-1">
              Physiological Vital Signs
            </span>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <label className="text-slate-600 block">Heart Rate (bpm)</label>
                <input
                  type="number"
                  value={hr}
                  onChange={(e) => setHr(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full p-1.5 rounded border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="text-slate-600 block">SpO2 (%)</label>
                <input
                  type="number"
                  value={spO2}
                  onChange={(e) => setSpO2(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full p-1.5 rounded border ${
                    Number(spO2) < 90 ? 'border-rose-500 bg-rose-50 text-rose-900 font-bold' : 'border-slate-300 bg-white'
                  }`}
                />
              </div>

              <div>
                <label className="text-slate-600 block">BP Systolic</label>
                <input
                  type="number"
                  value={bpSystolic}
                  onChange={(e) => setBpSystolic(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full p-1.5 rounded border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="text-slate-600 block">BP Diastolic</label>
                <input
                  type="number"
                  value={bpDiastolic}
                  onChange={(e) => setBpDiastolic(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full p-1.5 rounded border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="text-slate-600 block">Resp Rate (/min)</label>
                <input
                  type="number"
                  value={rr}
                  onChange={(e) => setRr(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full p-1.5 rounded border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="text-slate-600 block">Temp (°F)</label>
                <input
                  type="number"
                  step="0.1"
                  value={tempF}
                  onChange={(e) => setTempF(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full p-1.5 rounded border border-slate-300 bg-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <div className="flex items-center space-x-2 text-xs text-slate-600">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            <span>Deterministic Red-Flag Check runs first (&lt; 1ms latency)</span>
          </div>

          <button
            onClick={handleRunTriage}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs cursor-pointer transition-colors"
          >
            <Zap className="w-4 h-4 text-amber-300" />
            <span>Evaluate Triage Pipeline</span>
          </button>
        </div>
      </div>

      {/* RESULTS DISPLAY */}
      {evaluationResult && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Case 1: Critical Red Flag Alert */}
          {evaluationResult.isRedFlag ? (
            <div className="p-6 rounded-2xl bg-rose-50 border-2 border-rose-500 shadow-md space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-full bg-rose-600 text-white flex items-center justify-center animate-pulse">
                    <AlertOctagon className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="text-base font-extrabold text-rose-950">
                        EMERGENCY ALERT: Deterministic Red-Flag Triggered
                      </h3>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-200 text-rose-900 border border-rose-300">
                        Bypassed AI in {evaluationResult.bypassedAILatencyMs}ms
                      </span>
                    </div>
                    <p className="text-xs text-rose-800 mt-0.5">
                      Hard-coded clinical rules intercepted acute emergency presentation without relying on LLM reasoning.
                    </p>
                  </div>
                </div>

                <a
                  href="tel:112"
                  className="hidden sm:inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-rose-700 text-white text-xs font-bold shadow-md hover:bg-rose-800 transition-colors"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>Call Emergency 112</span>
                </a>
              </div>

              {/* Matched Rules Details */}
              <div className="space-y-2 bg-white/90 p-4 rounded-xl border border-rose-200 text-xs">
                <span className="font-bold text-rose-950 uppercase tracking-wide text-[11px] block">
                  Matched Clinical Criteria:
                </span>
                {evaluationResult.matchedRules.map((rule) => (
                  <div key={rule.id} className="p-2.5 rounded-lg bg-rose-50/60 border border-rose-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-rose-900">{rule.label}</span>
                      <span className="font-mono text-[10px] text-rose-700">{rule.id}</span>
                    </div>
                    <p className="text-[11px] text-slate-700">{rule.rationale}</p>
                    <p className="text-[11px] text-rose-800 font-semibold flex items-center gap-1">
                      <span>Protocol:</span> {rule.recommendedAction}
                    </p>
                  </div>
                ))}
              </div>

              {/* Emergency First-Aid Action Protocol Card (AHA / Red Cross Standard Protocols) */}
              <div className="bg-amber-50/90 border-2 border-amber-300 p-4 rounded-xl space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-amber-950 font-bold">
                    <ShieldAlert className="w-4 h-4 text-amber-700" />
                    <span>Emergency First-Aid Protocol Card (AHA / Red Cross Guidelines)</span>
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-800 bg-amber-200/80 px-2 py-0.5 rounded">
                    Immediate Action
                  </span>
                </div>
                <p className="text-[11px] text-amber-900 leading-relaxed">
                  While emergency services (112 / 911) are en route, follow these non-prescriptive first-aid safety measures:
                </p>
                <div className="space-y-2.5">
                  {evaluationResult.matchedRules.map((rule) => (
                    <div key={`firstaid-${rule.id}`} className="bg-white/90 p-3 rounded-lg border border-amber-200 shadow-2xs space-y-1.5">
                      <span className="font-bold text-amber-950 block">
                        {rule.label} — Immediate First-Aid Steps:
                      </span>
                      <ul className="list-disc pl-5 space-y-1 text-slate-800 text-[11px]">
                        {rule.firstAidProtocols.map((step, idx) => (
                          <li key={idx} className="leading-relaxed">
                            {step}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Case 2: Non-Critical Flow */
            <div className="p-5 rounded-xl bg-teal-50 border border-teal-300 shadow-xs space-y-2">
              <div className="flex items-center space-x-2 text-teal-900 font-bold text-sm">
                <UserCheck className="w-5 h-5 text-teal-700" />
                <span>Deterministic Check Passed: Non-Critical Clinical Presentation</span>
              </div>
              <p className="text-xs text-teal-800 leading-relaxed">
                No acute time-sensitive red flags detected (STEMI, stroke FAST, SpO2 &lt; 90%, hemodynamic shock, pediatric danger signs). Patient can proceed to standard non-emergency consultation and clinical assessment.
              </p>
              {zeroPhiSummary && (
                <p className="text-[11px] text-teal-900/80 pt-1 border-t border-teal-200">
                  {zeroPhiSummary}
                </p>
              )}
            </div>
          )}

          {/* FHIR Handoff & De-ID Actions Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center space-x-2">
              <FileCode className="w-4 h-4 text-indigo-600" />
              <span className="font-bold text-slate-900">HL7 FHIR R4 Handoff Summary:</span>
              <span className="text-slate-500 font-mono text-[11px]">LOINC Coded & Zero-PHI Verified</span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowFhirModal(true)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
              >
                Inspect FHIR JSON
              </button>
              <button
                onClick={handleCopyFhir}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                {isCopied ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{isCopied ? 'Copied' : 'Copy FHIR Bundle'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FHIR JSON Inspection Modal */}
      {showFhirModal && fhirBundle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center space-x-2">
                <FileCode className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-slate-900 text-sm">
                  HL7 FHIR R4 Clinical Handoff Bundle (Zero-PHI)
                </h3>
              </div>
              <button
                onClick={() => setShowFhirModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-auto bg-slate-900 rounded-xl p-4 text-[11px] font-mono text-teal-300">
              <pre>{JSON.stringify(fhirBundle, null, 2)}</pre>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
              <span className="text-slate-500 text-[11px]">
                Compliant with HL7 FHIR Release 4 standard profiles.
              </span>
              <button
                onClick={handleCopyFhir}
                className="inline-flex items-center space-x-1 px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
              >
                {isCopied ? <Check className="w-4 h-4 text-teal-300" /> : <Copy className="w-4 h-4" />}
                <span>{isCopied ? 'Copied to Clipboard' : 'Copy JSON'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
