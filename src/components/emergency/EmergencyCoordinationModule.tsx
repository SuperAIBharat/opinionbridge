import React, { useState, useMemo } from 'react';
import {
  Clock,
  UserPlus,
  History,
  AlertOctagon,
  AlertTriangle,
  X,
  Sparkles,
  Zap,
  ListOrdered,
} from 'lucide-react';
import { ClinicalTriageEngine } from './ClinicalTriageEngine';
import {
  EmergencySimulationCase,
  TimestampedObservation,
  ClinicianAssignedPriority,
  INITIAL_SYNTHETIC_SIMULATION_CASES,
  PRIORITY_CONFIG,
  EmergencyAuditEvent,
} from '../../data/emergencySimulationData';

interface EmergencyCoordinationModuleProps {
  onBackToMain: () => void;
}

export const EmergencyCoordinationModule: React.FC<EmergencyCoordinationModuleProps> = () => {
  // Sub-tab selection: 'triage_engine' (Two-stage red-flag + FHIR) vs 'clinician_queue' (Operational Queue)
  const [emergencySubTab, setEmergencySubTab] = useState<'triage_engine' | 'clinician_queue'>('triage_engine');

  // Cases in-memory simulation store
  const [cases, setCases] = useState<EmergencySimulationCase[]>(
    INITIAL_SYNTHETIC_SIMULATION_CASES
  );

  // Active selected case for details / observation entry / handoff
  const [selectedCaseId, setSelectedCaseId] = useState<string>('SIM-PT-102');

  // New Patient Arrival Modal state
  const [isArrivalModalOpen, setIsArrivalModalOpen] = useState(false);
  const [newPatientName, setNewPatientName] = useState('');
  const [newPatientAge, setNewPatientAge] = useState(45);
  const [newPatientGender, setNewPatientGender] = useState('Female');
  const [newChiefComplaint, setNewChiefComplaint] = useState('');

  // Observation Entry Modal state
  const [isObservationModalOpen, setIsObservationModalOpen] = useState(false);
  const [obsHR, setObsHR] = useState<number | ''>(80);
  const [obsBPSystolic, setObsBPSystolic] = useState<number | ''>(120);
  const [obsBPDiastolic, setObsBPDiastolic] = useState<number | ''>(80);
  const [obsRR, setObsRR] = useState<number | ''>(16);
  const [obsSpO2, setObsSpO2] = useState<number | ''>(98);
  const [obsTemp, setObsTemp] = useState<number | ''>(98.6);
  const [obsSymptoms, setObsSymptoms] = useState('');
  const [obsStaffNotes, setObsStaffNotes] = useState('');

  // Clinician Priority Assignment Modal state
  const [isPriorityModalOpen, setIsPriorityModalOpen] = useState(false);
  const [selectedPriority, setSelectedPriority] = useState<ClinicianAssignedPriority>('level_3_urgent');
  const [clinicianRationale, setClinicianRationale] = useState('');
  const [clinicianStaffName, setClinicianStaffName] = useState('Dr. Rebecca Martinez, MD');

  // AI Fact-Only Handoff Summary state
  const [generatedHandoffSummary, setGeneratedHandoffSummary] = useState<string | null>(null);
  const [isGeneratingHandoff, setIsGeneratingHandoff] = useState(false);

  // Disconnected / Offline Simulation state
  const [isOfflineSimulated, setIsOfflineSimulated] = useState(false);

  const selectedCase = useMemo(
    () => cases.find((c) => c.id === selectedCaseId) || cases[0],
    [cases, selectedCaseId]
  );

  // Operational Sorting Rule:
  // 1. Unassessed cases flagged at the top for immediate clinician assessment (sortRank 0)
  // 2. High priority (Level 1 -> 2 -> 3 -> 4 -> 5)
  // 3. Explicit tie-break rule: Arrival time FIFO (longest waiting first within same priority)
  const sortedCases = useMemo(() => {
    return [...cases].sort((a, b) => {
      const rankA = PRIORITY_CONFIG[a.clinicianPriority].sortRank;
      const rankB = PRIORITY_CONFIG[b.clinicianPriority].sortRank;

      if (rankA !== rankB) {
        return rankA - rankB;
      }
      // Visible tie-break rule: Earliest arrival time first (longest waiting time)
      return a.arrivalTime - b.arrivalTime;
    });
  }, [cases]);

  // Register new patient arrival
  const handleRegisterArrival = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = `SIM-PT-${cases.length + 101}`;
    const now = Date.now();

    const newCase: EmergencySimulationCase = {
      id: newId,
      syntheticPatientName: `${newPatientName || 'Synthetic Patient'} [DEMO]`,
      syntheticAge: Number(newPatientAge) || 40,
      syntheticGender: newPatientGender,
      arrivalTime: now,
      chiefComplaint: newChiefComplaint || 'Reported acute discomfort',
      clinicianPriority: 'unassigned', // Unassessed queue
      observations: [],
      events: [
        {
          id: `evt-${Date.now()}-1`,
          timestamp: now,
          actor: 'Triage Desk Staff [DEMO]',
          eventType: 'arrival_registered',
          summary: 'Arrival registered. Queued for clinician assessment.',
        },
      ],
      status: 'waiting',
      escalationActive: false,
      reassessmentDueMinutes: 15,
    };

    setCases((prev) => [newCase, ...prev]);
    setSelectedCaseId(newId);
    setIsArrivalModalOpen(false);
    setNewPatientName('');
    setNewChiefComplaint('');
  };

  // Add staff observation
  const handleAddObservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase) return;

    const now = Date.now();
    const newObs: TimestampedObservation = {
      id: `obs-${Date.now()}`,
      recordedAt: now,
      recordedByStaff: 'Triage Nurse [DEMO]',
      heartRateBpm: obsHR === '' ? undefined : Number(obsHR),
      bloodPressureSystolic: obsBPSystolic === '' ? undefined : Number(obsBPSystolic),
      bloodPressureDiastolic: obsBPDiastolic === '' ? undefined : Number(obsBPDiastolic),
      respiratoryRate: obsRR === '' ? undefined : Number(obsRR),
      oxygenSaturationPct: obsSpO2 === '' ? undefined : Number(obsSpO2),
      temperatureF: obsTemp === '' ? undefined : Number(obsTemp),
      reportedSymptoms: obsSymptoms || 'Symptoms recorded at observation station.',
      staffNotes: obsStaffNotes,
    };

    const auditEvent: EmergencyAuditEvent = {
      id: `evt-${Date.now()}`,
      timestamp: now,
      actor: 'Triage Nurse [DEMO]',
      eventType: 'observation_recorded',
      summary: `Observation recorded: HR ${obsHR || '--'}, BP ${obsBPSystolic || '--'}/${obsBPDiastolic || '--'}, SpO2 ${obsSpO2 || '--'}%`,
    };

    setCases((prev) =>
      prev.map((c) =>
        c.id === selectedCase.id
          ? {
              ...c,
              observations: [newObs, ...c.observations],
              events: [auditEvent, ...c.events],
            }
          : c
      )
    );

    setIsObservationModalOpen(false);
  };

  // Clinician assigns priority
  const handleAssignPriority = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase) return;

    const now = Date.now();
    const auditEvent: EmergencyAuditEvent = {
      id: `evt-${Date.now()}`,
      timestamp: now,
      actor: clinicianStaffName,
      eventType: 'clinician_priority_assigned',
      summary: `Clinician assigned priority: ${PRIORITY_CONFIG[selectedPriority].label}`,
      previousPriority: selectedCase.clinicianPriority,
      newPriority: selectedPriority,
      reason: clinicianRationale || 'Clinical assessment of presentation and recorded observations.',
    };

    setCases((prev) =>
      prev.map((c) =>
        c.id === selectedCase.id
          ? {
              ...c,
              clinicianPriority: selectedPriority,
              priorityAssignedByClinician: clinicianStaffName,
              priorityAssignedAt: now,
              priorityRationale: clinicianRationale,
              reassessmentDueMinutes: PRIORITY_CONFIG[selectedPriority].defaultReassessmentMins,
              events: [auditEvent, ...c.events],
            }
          : c
      )
    );

    setIsPriorityModalOpen(false);
  };

  // Escalate to clinician
  const handleEscalateCase = () => {
    if (!selectedCase) return;
    const now = Date.now();

    const auditEvent: EmergencyAuditEvent = {
      id: `evt-${Date.now()}`,
      timestamp: now,
      actor: 'Triage Floor Staff [DEMO]',
      eventType: 'escalated_to_clinician',
      summary: 'ESCALATION ALERT triggered: Staff requested immediate clinician reassessment.',
      reason: 'Observed change in patient comfort or symptom report.',
    };

    setCases((prev) =>
      prev.map((c) =>
        c.id === selectedCase.id
          ? {
              ...c,
              escalationActive: true,
              escalationReason: 'Staff requested immediate attending review.',
              events: [auditEvent, ...c.events],
            }
          : c
      )
    );
  };

  // Clinician acknowledges escalation
  const handleAcknowledgeEscalation = () => {
    if (!selectedCase) return;
    const now = Date.now();

    const auditEvent: EmergencyAuditEvent = {
      id: `evt-${Date.now()}`,
      timestamp: now,
      actor: 'Attending Clinician [DEMO]',
      eventType: 'clinician_acknowledged',
      summary: 'Clinician acknowledged escalation alert; patient evaluated at bedside.',
    };

    setCases((prev) =>
      prev.map((c) =>
        c.id === selectedCase.id
          ? {
              ...c,
              escalationActive: false,
              events: [auditEvent, ...c.events],
            }
          : c
      )
    );
  };

  // Generate Fact-Only Handoff Summary
  // STRICT INVARIANT: Summarizes ONLY entered facts, timestamps, and attribution.
  // Never diagnoses, evaluates acuity, or invents normal vitals.
  const handleGenerateHandoffSummary = () => {
    if (!selectedCase) return;
    setIsGeneratingHandoff(true);

    setTimeout(() => {
      const latestObs = selectedCase.observations[0];
      const elapsedMins = Math.round((Date.now() - selectedCase.arrivalTime) / (1000 * 60));

      const summaryText =
        `CLINICAL HANDOFF SUMMARY (FACTS-ONLY PROTOCOL) [DEMO]\n` +
        `Patient: ${selectedCase.syntheticPatientName} (${selectedCase.syntheticAge} yo ${selectedCase.syntheticGender})\n` +
        `Identifier: ${selectedCase.id}\n` +
        `Arrival Time: ${new Date(selectedCase.arrivalTime).toLocaleTimeString()} (${elapsedMins} mins elapsed)\n` +
        `Reported Chief Complaint: "${selectedCase.chiefComplaint}"\n` +
        `Clinician-Assigned Priority: ${PRIORITY_CONFIG[selectedCase.clinicianPriority].label} (Assigned by: ${selectedCase.priorityAssignedByClinician || 'Unassigned - In Unassessed Queue'})\n` +
        `Priority Rationale: ${selectedCase.priorityRationale || 'Pending evaluation'}\n` +
        `Latest Recorded Vitals (${latestObs ? new Date(latestObs.recordedAt).toLocaleTimeString() : 'No observations recorded'}):\n` +
        `  - Heart Rate: ${latestObs?.heartRateBpm ?? 'MISSING/NOT RECORDED'}\n` +
        `  - Blood Pressure: ${latestObs?.bloodPressureSystolic ? `${latestObs.bloodPressureSystolic}/${latestObs.bloodPressureDiastolic}` : 'MISSING/NOT RECORDED'}\n` +
        `  - SpO2: ${latestObs?.oxygenSaturationPct ? `${latestObs.oxygenSaturationPct}%` : 'MISSING/NOT RECORDED'}\n` +
        `  - Respiratory Rate: ${latestObs?.respiratoryRate ?? 'MISSING/NOT RECORDED'}\n` +
        `  - Temperature: ${latestObs?.temperatureF ? `${latestObs.temperatureF} °F` : 'MISSING/NOT RECORDED'}\n` +
        `Staff Recorded Symptoms: ${latestObs?.reportedSymptoms || 'None documented'}\n` +
        `Escalation Status: ${selectedCase.escalationActive ? 'ACTIVE ESCALATION PENDING' : 'Normal monitoring'}\n` +
        `Audit Events Recorded: ${selectedCase.events.length} event(s)\n\n` +
        `* SAFETY RULE: This handoff summary compiles entered observations only. All clinical decisions, diagnostic determinations, and care interventions remain the sole responsibility of the attending clinician.`;

      setGeneratedHandoffSummary(summaryText);
      setIsGeneratingHandoff(false);
    }, 600);
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* PERSISTENT CRITICAL WARNING & SIMULATION BANNER */}
      <div className="bg-rose-950 text-white rounded-xl p-4 shadow-md border-2 border-rose-600 space-y-2">
        <div className="flex items-center space-x-2 text-rose-300 font-bold text-sm uppercase tracking-wider">
          <AlertOctagon className="w-5 h-5 text-rose-400 shrink-0" />
          <span>Simulation — not for clinical use. OpinionBridge is not an emergency service. Call local emergency services immediately for urgent medical needs.</span>
        </div>
        <p className="text-xs text-rose-100 leading-relaxed">
          <strong>OPERATIONAL SIMULATION NOTICE:</strong> This is a clinician-supervised operational prototype designed solely for queue visibility, elapsed waiting time tracking, and staff handoff summaries. It is <strong>NOT an autonomous triage system, clinical decision support system, or emergency response service</strong>. Acuity/priority is assigned solely by qualified human clinicians (standard clinical practice is acuity-based triage, not first-come first-served). Call local emergency services immediately for urgent medical needs.
        </p>
      </div>

      {/* Module Title & Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900">
              Emergency Coordination Simulation Workspace
            </h2>
            <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-bold bg-slate-200 text-slate-800">
              Staff Portal [SIMULATION]
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Operational workflow for timestamped intake, clinician priority management, reassessment alerts, and audit history.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {/* Simulate Disconnected Client Warning Toggle */}
          <button
            type="button"
            onClick={() => setIsOfflineSimulated(!isOfflineSimulated)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              isOfflineSimulated
                ? 'bg-amber-100 text-amber-900 border-amber-300'
                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
            }`}
            title="Simulate network loss / disconnected client"
          >
            {isOfflineSimulated ? '⚠️ Disconnected Client (Warning Active)' : 'Client: Connected (Live)'}
          </button>

          {emergencySubTab === 'clinician_queue' && (
            <button
              type="button"
              onClick={() => setIsArrivalModalOpen(true)}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register Arrival</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-Tab Navigation Bar */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setEmergencySubTab('triage_engine')}
          className={`inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            emergencySubTab === 'triage_engine'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Zap className="w-4 h-4 text-amber-300" />
          <span>Red-Flag Safety Engine & Vignettes</span>
        </button>

        <button
          onClick={() => setEmergencySubTab('clinician_queue')}
          className={`inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            emergencySubTab === 'clinician_queue'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <ListOrdered className="w-4 h-4" />
          <span>Clinician Patient Queue ({cases.length})</span>
        </button>
      </div>

      {/* View 1: Two-Stage Red-Flag Safety Engine & Clinical Vignette Benchmarks */}
      {emergencySubTab === 'triage_engine' && (
        <ClinicalTriageEngine />
      )}

      {/* View 2: Clinician Patient Queue */}
      {emergencySubTab === 'clinician_queue' && (
        <>
          {isOfflineSimulated && (
            <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-xs text-amber-950 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Disconnected Client Warning:</strong> Local client has lost connectivity with the emergency coordination server. Displayed wait times and queue statuses may be stale. Do not rely on local display for critical handoffs until reconnected.
              </span>
            </div>
          )}

          {/* Main Grid: Left = Operational Queue | Right = Patient Detail & Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Queue View (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Clinician Priority Queue ({cases.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Tie-Break Rule: Arrival Timestamp FIFO (Longest waiting first)
                </p>
              </div>
              <span className="text-[10px] font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                Sorted by Clinician Acuity
              </span>
            </div>

            <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
              {sortedCases.map((c) => {
                const isSelected = c.id === selectedCase.id;
                const config = PRIORITY_CONFIG[c.clinicianPriority];
                const elapsedMins = Math.round((Date.now() - c.arrivalTime) / (1000 * 60));
                const isReassessmentDue = elapsedMins >= c.reassessmentDueMinutes;

                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedCaseId(c.id)}
                    className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all space-y-2 ${
                      isSelected
                        ? 'border-indigo-500 ring-2 ring-indigo-100 bg-indigo-50/20 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-900">{c.syntheticPatientName}</span>
                        <span className="text-[10px] font-mono text-slate-400">({c.id})</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${config.colorClass}`}>
                        {config.shortCode} • {config.label}
                      </span>
                    </div>

                    <p className="text-slate-600 text-xs line-clamp-1">
                      <strong>Complaint:</strong> {c.chiefComplaint}
                    </p>

                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 text-slate-500">
                      <span className="flex items-center gap-1 font-mono">
                        <Clock className="w-3 h-3 text-slate-400" />
                        Wait: {elapsedMins} min
                      </span>

                      {c.escalationActive && (
                        <span className="px-2 py-0.5 rounded bg-rose-600 text-white font-bold text-[10px] animate-pulse">
                          ESCALATION ACTIVE
                        </span>
                      )}

                      {!c.escalationActive && isReassessmentDue && (
                        <span className="px-2 py-0.5 rounded bg-amber-500 text-white font-bold text-[10px]">
                          Reassessment Due ({c.reassessmentDueMinutes}m)
                        </span>
                      )}

                      {!c.escalationActive && !isReassessmentDue && (
                        <span>Next Review: {c.reassessmentDueMinutes - elapsedMins}m</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Patient Detail, Observation Log, Audit History, Handoff (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          {selectedCase ? (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-5">
              {/* Patient Banner */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-lg font-bold text-slate-900">
                      {selectedCase.syntheticPatientName}
                    </h3>
                    <span className="text-xs text-slate-500">
                      {selectedCase.syntheticAge} yo {selectedCase.syntheticGender} • ID: {selectedCase.id}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 mt-1">
                    <strong>Chief Complaint:</strong> "{selectedCase.chiefComplaint}"
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Arrived: {new Date(selectedCase.arrivalTime).toLocaleTimeString()} (
                    {Math.round((Date.now() - selectedCase.arrivalTime) / (1000 * 60))} minutes ago)
                  </p>
                </div>

                {/* Priority Status Pill */}
                <div className="text-right">
                  <span
                    className={`inline-block px-3 py-1 rounded-md text-xs font-bold border ${
                      PRIORITY_CONFIG[selectedCase.clinicianPriority].colorClass
                    }`}
                  >
                    {PRIORITY_CONFIG[selectedCase.clinicianPriority].label}
                  </span>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Assigned By: {selectedCase.priorityAssignedByClinician || 'Awaiting Clinician Evaluation'}
                  </p>
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPriorityModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs"
                >
                  Clinician Priority Assignment
                </button>
                <button
                  type="button"
                  onClick={() => setIsObservationModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
                >
                  + Record Staff Observation
                </button>
                {!selectedCase.escalationActive ? (
                  <button
                    type="button"
                    onClick={handleEscalateCase}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors shadow-xs"
                  >
                    ⚠️ Escalate to Clinician
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleAcknowledgeEscalation}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-xs"
                  >
                    ✓ Acknowledge Escalation (Clinician)
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleGenerateHandoffSummary}
                  disabled={isGeneratingHandoff}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-teal-300 bg-teal-50 text-teal-800 hover:bg-teal-100 transition-colors shadow-xs ml-auto"
                >
                  <Sparkles className="w-3.5 h-3.5 inline mr-1" />
                  <span>Generate Fact-Only Handoff</span>
                </button>
              </div>

              {/* Observations Log */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
                  <span>Timestamped Staff Observations ({selectedCase.observations.length})</span>
                  {selectedCase.observations.length === 0 && (
                    <span className="text-rose-600 text-[11px] normal-case font-semibold">
                      ⚠️ No observations recorded yet
                    </span>
                  )}
                </h4>

                {selectedCase.observations.length === 0 ? (
                  <p className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-500 text-xs">
                    No clinical observations logged. Click "+ Record Staff Observation" to record vital signs and reported symptoms.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedCase.observations.map((obs) => (
                      <div
                        key={obs.id}
                        className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span className="font-semibold text-slate-700">{obs.recordedByStaff}</span>
                          <span className="font-mono">{new Date(obs.recordedAt).toLocaleTimeString()}</span>
                        </div>

                        {/* Vitals Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 py-1 text-[11px]">
                          <div className="bg-white p-1.5 rounded border border-slate-200">
                            <span className="text-slate-400 block">Heart Rate</span>
                            <span className="font-bold text-slate-800">{obs.heartRateBpm ?? '--'} bpm</span>
                          </div>
                          <div className="bg-white p-1.5 rounded border border-slate-200">
                            <span className="text-slate-400 block">Blood Pressure</span>
                            <span className="font-bold text-slate-800">
                              {obs.bloodPressureSystolic ? `${obs.bloodPressureSystolic}/${obs.bloodPressureDiastolic}` : '--'} mmHg
                            </span>
                          </div>
                          <div className="bg-white p-1.5 rounded border border-slate-200">
                            <span className="text-slate-400 block">SpO2</span>
                            <span className="font-bold text-slate-800">{obs.oxygenSaturationPct ? `${obs.oxygenSaturationPct}%` : '--'}</span>
                          </div>
                          <div className="bg-white p-1.5 rounded border border-slate-200">
                            <span className="text-slate-400 block">Resp. Rate</span>
                            <span className="font-bold text-slate-800">{obs.respiratoryRate ?? '--'} /min</span>
                          </div>
                        </div>

                        <p className="text-slate-700">
                          <strong>Reported Symptoms:</strong> {obs.reportedSymptoms}
                        </p>
                        {obs.staffNotes && (
                          <p className="text-slate-500 text-[11px] italic">
                            Staff Notes: {obs.staffNotes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Generated Handoff Summary Display */}
              {generatedHandoffSummary && (
                <div className="p-4 rounded-xl bg-teal-50/80 border border-teal-300 space-y-2 text-xs">
                  <div className="flex items-center justify-between pb-1 border-b border-teal-200">
                    <span className="font-bold text-teal-900 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-teal-700" />
                      Clinician Handoff Brief (Fact-Only Synthesis)
                    </span>
                    <button
                      type="button"
                      onClick={() => setGeneratedHandoffSummary(null)}
                      className="text-teal-700 hover:text-teal-900"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <pre className="font-mono text-[11px] text-slate-800 whitespace-pre-wrap max-h-52 overflow-y-auto bg-white/80 p-3 rounded-lg border border-teal-200">
                    {generatedHandoffSummary}
                  </pre>
                  <p className="text-[10px] text-teal-800">
                    * Exact Provenance: Synthesized strictly from staff-entered arrival times and recorded observations. No clinical inference or diagnostic assumptions added.
                  </p>
                </div>
              )}

              {/* Operational Audit Event Log */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-slate-500" />
                  <span>Immutable Event History & Priority Changes ({selectedCase.events.length})</span>
                </h4>

                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {selectedCase.events.map((evt) => (
                    <div
                      key={evt.id}
                      className="p-2 rounded bg-slate-50 border border-slate-200 text-[11px] flex items-start justify-between"
                    >
                      <div className="space-y-0.5">
                        <span className="font-semibold text-slate-800">{evt.summary}</span>
                        {evt.reason && (
                          <p className="text-slate-500 italic">Reason: {evt.reason}</p>
                        )}
                        <span className="text-[10px] text-slate-400 block">Actor: {evt.actor}</span>
                      </div>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0">
                        {new Date(evt.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 bg-white border border-dashed rounded-xl text-center text-slate-400 text-xs">
              Select a patient from the queue to view details.
            </div>
          )}
        </div>
      </div>
    </>
  )}

  {/* MODAL 1: REGISTER NEW ARRIVAL */}
      {isArrivalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 text-sm">
                Register Patient Arrival (Synthetic Intake)
              </h3>
              <button
                onClick={() => setIsArrivalModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterArrival} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Synthetic Patient Name:</label>
                <input
                  type="text"
                  required
                  value={newPatientName}
                  onChange={(e) => setNewPatientName(e.target.value)}
                  placeholder="e.g. Jordan Smith"
                  className="w-full p-2 border border-slate-300 rounded-md text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Age:</label>
                  <input
                    type="number"
                    required
                    value={newPatientAge}
                    onChange={(e) => setNewPatientAge(Number(e.target.value))}
                    className="w-full p-2 border border-slate-300 rounded-md text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gender:</label>
                  <select
                    value={newPatientGender}
                    onChange={(e) => setNewPatientGender(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Chief Complaint as Stated by Patient:</label>
                <textarea
                  required
                  rows={3}
                  value={newChiefComplaint}
                  onChange={(e) => setNewChiefComplaint(e.target.value)}
                  placeholder="e.g. Acute chest discomfort with shortness of breath..."
                  className="w-full p-2 border border-slate-300 rounded-md text-xs"
                />
              </div>

              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-[11px] text-slate-600">
                * Note: New patients enter the <strong>Unassessed Queue</strong>. The AI never assigns initial clinical priority. A human clinician must perform priority assignment.
              </div>

              <div className="pt-2 border-t border-slate-200 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsArrivalModalOpen(false)}
                  className="px-3.5 py-1.5 border border-slate-300 rounded-md text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 text-white rounded-md font-semibold hover:bg-indigo-700"
                >
                  Register in Queue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CLINICIAN PRIORITY ASSIGNMENT */}
      {isPriorityModalOpen && selectedCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 text-sm">
                Clinician Priority Assignment (Authorized Action)
              </h3>
              <button
                onClick={() => setIsPriorityModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAssignPriority} className="p-5 space-y-3.5 text-xs">
              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-amber-900 text-[11px]">
                <strong>Safety Policy Invariant:</strong> Priority assignment is restricted to human clinicians. The LLM is strictly prohibited from assigning acuity, downgrading priority, or deciding that a patient can wait.
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Clinician Priority Category:</label>
                <select
                  value={selectedPriority}
                  onChange={(e) => setSelectedPriority(e.target.value as ClinicianAssignedPriority)}
                  className="w-full p-2 border border-slate-300 rounded-md bg-white text-xs font-semibold"
                >
                  <option value="level_1_immediate">Level 1 — Immediate (Immediate Resuscitation)</option>
                  <option value="level_2_very_urgent">Level 2 — Very Urgent (High Acuity)</option>
                  <option value="level_3_urgent">Level 3 — Urgent</option>
                  <option value="level_4_standard">Level 4 — Standard Care</option>
                  <option value="level_5_non_urgent">Level 5 — Non-Urgent</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Attending Clinician Name:</label>
                <input
                  type="text"
                  required
                  value={clinicianStaffName}
                  onChange={(e) => setClinicianStaffName(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-md text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Clinical Rationale for Priority:</label>
                <textarea
                  required
                  rows={3}
                  value={clinicianRationale}
                  onChange={(e) => setClinicianRationale(e.target.value)}
                  placeholder="Document clinical assessment findings supporting priority..."
                  className="w-full p-2 border border-slate-300 rounded-md text-xs"
                />
              </div>

              <div className="pt-2 border-t border-slate-200 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsPriorityModalOpen(false)}
                  className="px-3.5 py-1.5 border border-slate-300 rounded-md text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 text-white rounded-md font-semibold hover:bg-indigo-700"
                >
                  Confirm Priority Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: RECORD OBSERVATION */}
      {isObservationModalOpen && selectedCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 text-sm">
                Record Timestamped Staff Observation
              </h3>
              <button
                onClick={() => setIsObservationModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddObservation} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Heart Rate (bpm):</label>
                  <input
                    type="number"
                    value={obsHR}
                    onChange={(e) => setObsHR(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">BP Systolic:</label>
                  <input
                    type="number"
                    value={obsBPSystolic}
                    onChange={(e) => setObsBPSystolic(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">BP Diastolic:</label>
                  <input
                    type="number"
                    value={obsBPDiastolic}
                    onChange={(e) => setObsBPDiastolic(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Resp Rate (/min):</label>
                  <input
                    type="number"
                    value={obsRR}
                    onChange={(e) => setObsRR(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">SpO2 (%):</label>
                  <input
                    type="number"
                    value={obsSpO2}
                    onChange={(e) => setObsSpO2(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Temp (°F):</label>
                  <input
                    type="number"
                    step="0.1"
                    value={obsTemp}
                    onChange={(e) => setObsTemp(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-300 rounded text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reported Symptoms / Patient Description:</label>
                <input
                  type="text"
                  required
                  value={obsSymptoms}
                  onChange={(e) => setObsSymptoms(e.target.value)}
                  placeholder="e.g. Diaphoresis resolved, mild intermittent ache continues"
                  className="w-full p-2 border border-slate-300 rounded text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Staff Notes:</label>
                <input
                  type="text"
                  value={obsStaffNotes}
                  onChange={(e) => setObsStaffNotes(e.target.value)}
                  placeholder="e.g. Oxygen administered via nasal cannula at 2L/min"
                  className="w-full p-2 border border-slate-300 rounded text-xs"
                />
              </div>

              <div className="pt-2 border-t border-slate-200 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsObservationModalOpen(false)}
                  className="px-3.5 py-1.5 border border-slate-300 rounded text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 text-white rounded font-semibold hover:bg-indigo-700"
                >
                  Save Observation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
