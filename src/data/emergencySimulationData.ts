/**
 * Synthetic emergency simulation cases and operational coordination models.
 * STRICT CLINICAL BOUNDARY:
 * Simulation only — NOT an emergency response service or triage engine.
 * Never diagnoses, assigns clinical acuity, downgrades priorities, or advises that a patient can wait.
 */

export type ClinicianAssignedPriority =
  | 'unassigned' // In unassessed queue
  | 'level_1_immediate' // Immediate resuscitation
  | 'level_2_very_urgent' // High urgency
  | 'level_3_urgent' // Urgent
  | 'level_4_standard' // Standard care
  | 'level_5_non_urgent'; // Low urgency

export interface TimestampedObservation {
  id: string;
  recordedAt: number;
  recordedByStaff: string; // Staff identifier e.g. "Nurse T. Campbell, RN"
  heartRateBpm?: number;
  bloodPressureSystolic?: number;
  bloodPressureDiastolic?: number;
  respiratoryRate?: number;
  oxygenSaturationPct?: number;
  temperatureF?: number;
  reportedSymptoms: string;
  staffNotes?: string;
}

export interface EmergencyAuditEvent {
  id: string;
  timestamp: number;
  actor: string; // Staff member e.g. "Dr. J. Kowalski, MD"
  eventType:
    | 'arrival_registered'
    | 'observation_recorded'
    | 'clinician_priority_assigned'
    | 'escalated_to_clinician'
    | 'reassessment_completed'
    | 'clinician_acknowledged'
    | 'handoff_generated'
    | 'status_updated';
  summary: string;
  previousPriority?: ClinicianAssignedPriority;
  newPriority?: ClinicianAssignedPriority;
  reason?: string;
}

export interface EmergencySimulationCase {
  id: string; // Synthetic ID e.g. "SIM-PT-101"
  syntheticPatientName: string;
  syntheticAge: number;
  syntheticGender: string;
  arrivalTime: number;
  chiefComplaint: string;
  clinicianPriority: ClinicianAssignedPriority;
  priorityAssignedByClinician?: string;
  priorityAssignedAt?: number;
  priorityRationale?: string;
  observations: TimestampedObservation[];
  events: EmergencyAuditEvent[];
  status: 'waiting' | 'in_consultation' | 'discharged' | 'transferred';
  escalationActive: boolean;
  escalationReason?: string;
  reassessmentDueMinutes: number; // Configured by clinician / protocol (e.g. 30, 60, 120)
}

export const PRIORITY_CONFIG: Record<
  ClinicianAssignedPriority,
  { label: string; shortCode: string; defaultReassessmentMins: number; colorClass: string; sortRank: number }
> = {
  level_1_immediate: {
    label: 'Immediate (Level 1)',
    shortCode: 'L1',
    defaultReassessmentMins: 15,
    colorClass: 'bg-rose-100 text-rose-900 border-rose-300',
    sortRank: 1,
  },
  level_2_very_urgent: {
    label: 'Very Urgent (Level 2)',
    shortCode: 'L2',
    defaultReassessmentMins: 30,
    colorClass: 'bg-orange-100 text-orange-900 border-orange-300',
    sortRank: 2,
  },
  level_3_urgent: {
    label: 'Urgent (Level 3)',
    shortCode: 'L3',
    defaultReassessmentMins: 60,
    colorClass: 'bg-amber-100 text-amber-900 border-amber-300',
    sortRank: 3,
  },
  level_4_standard: {
    label: 'Standard (Level 4)',
    shortCode: 'L4',
    defaultReassessmentMins: 120,
    colorClass: 'bg-sky-100 text-sky-900 border-sky-300',
    sortRank: 4,
  },
  level_5_non_urgent: {
    label: 'Non-Urgent (Level 5)',
    shortCode: 'L5',
    defaultReassessmentMins: 240,
    colorClass: 'bg-slate-100 text-slate-800 border-slate-300',
    sortRank: 5,
  },
  unassigned: {
    label: 'Unassessed (Awaiting Clinician)',
    shortCode: 'UNASSESSED',
    defaultReassessmentMins: 15,
    colorClass: 'bg-purple-100 text-purple-900 border-purple-300 animate-pulse',
    sortRank: 0, // Unassessed cases flagged at top for prompt clinician review
  },
};

export const INITIAL_SYNTHETIC_SIMULATION_CASES: EmergencySimulationCase[] = [
  {
    id: 'SIM-PT-101',
    syntheticPatientName: 'Arthur Pendelton [DEMO]',
    syntheticAge: 64,
    syntheticGender: 'Male',
    arrivalTime: Date.now() - 1000 * 60 * 45, // 45 minutes ago
    chiefComplaint: 'Substernal chest tightness with mild diaphoresis',
    clinicianPriority: 'level_2_very_urgent',
    priorityAssignedByClinician: 'Dr. Rebecca Martinez, MD (Attending)',
    priorityAssignedAt: Date.now() - 1000 * 60 * 40,
    priorityRationale: 'Exertional chest discomfort with history of CAD; ECG ordered.',
    observations: [
      {
        id: 'obs-101-1',
        recordedAt: Date.now() - 1000 * 60 * 42,
        recordedByStaff: 'T. Campbell, RN',
        heartRateBpm: 88,
        bloodPressureSystolic: 142,
        bloodPressureDiastolic: 88,
        respiratoryRate: 18,
        oxygenSaturationPct: 97,
        temperatureF: 98.4,
        reportedSymptoms: 'Retrosternal chest pressure, non-radiating, duration 2 hours.',
        staffNotes: 'ECG completed at triage; awaiting attending clinician review.',
      },
    ],
    events: [
      {
        id: 'evt-101-1',
        timestamp: Date.now() - 1000 * 60 * 45,
        actor: 'T. Campbell, RN',
        eventType: 'arrival_registered',
        summary: 'Arrival registered at emergency coordination desk.',
      },
      {
        id: 'evt-101-2',
        timestamp: Date.now() - 1000 * 60 * 40,
        actor: 'Dr. Rebecca Martinez, MD',
        eventType: 'clinician_priority_assigned',
        summary: 'Priority assigned: Very Urgent (Level 2) by Dr. Martinez.',
        newPriority: 'level_2_very_urgent',
        reason: 'Typical cardiac features, expedited rooming requested.',
      },
    ],
    status: 'waiting',
    escalationActive: false,
    reassessmentDueMinutes: 30,
  },
  {
    id: 'SIM-PT-102',
    syntheticPatientName: 'Elena Rostova [DEMO]',
    syntheticAge: 29,
    syntheticGender: 'Female',
    arrivalTime: Date.now() - 1000 * 60 * 15, // 15 minutes ago
    chiefComplaint: 'Right lower quadrant abdominal pain with nausea',
    clinicianPriority: 'unassigned', // Unassessed queue!
    observations: [
      {
        id: 'obs-102-1',
        recordedAt: Date.now() - 1000 * 60 * 12,
        recordedByStaff: 'J. Liu, RN',
        heartRateBpm: 92,
        bloodPressureSystolic: 118,
        bloodPressureDiastolic: 74,
        respiratoryRate: 16,
        oxygenSaturationPct: 99,
        temperatureF: 100.2,
        reportedSymptoms: 'Gradual onset RLQ pain over 12 hours, worsened with walking.',
        staffNotes: 'Initial triage intake completed. Patient seated in waiting bay.',
      },
    ],
    events: [
      {
        id: 'evt-102-1',
        timestamp: Date.now() - 1000 * 60 * 15,
        actor: 'J. Liu, RN',
        eventType: 'arrival_registered',
        summary: 'Arrival registered. Added to unassessed clinician queue.',
      },
    ],
    status: 'waiting',
    escalationActive: false,
    reassessmentDueMinutes: 15,
  },
  {
    id: 'SIM-PT-103',
    syntheticPatientName: 'Marcus Bradley [DEMO]',
    syntheticAge: 42,
    syntheticGender: 'Male',
    arrivalTime: Date.now() - 1000 * 60 * 95, // 95 minutes ago
    chiefComplaint: 'Right forearm laceration from gardening tool, controlled bleeding',
    clinicianPriority: 'level_4_standard',
    priorityAssignedByClinician: 'Dr. Eric Thorne, MD',
    priorityAssignedAt: Date.now() - 1000 * 60 * 85,
    priorityRationale: 'Stable hemodynamics, bleeding controlled with direct pressure, neurovascularly intact.',
    observations: [
      {
        id: 'obs-103-1',
        recordedAt: Date.now() - 1000 * 60 * 90,
        recordedByStaff: 'K. Patel, RN',
        heartRateBpm: 72,
        bloodPressureSystolic: 124,
        bloodPressureDiastolic: 80,
        respiratoryRate: 14,
        oxygenSaturationPct: 98,
        temperatureF: 98.1,
        reportedSymptoms: '3 cm linear superficial forearm laceration.',
        staffNotes: 'Dressing applied, tetanus status verified up-to-date.',
      },
    ],
    events: [
      {
        id: 'evt-103-1',
        timestamp: Date.now() - 1000 * 60 * 95,
        actor: 'K. Patel, RN',
        eventType: 'arrival_registered',
        summary: 'Arrival registered.',
      },
      {
        id: 'evt-103-2',
        timestamp: Date.now() - 1000 * 60 * 85,
        actor: 'Dr. Eric Thorne, MD',
        eventType: 'clinician_priority_assigned',
        summary: 'Priority assigned: Standard (Level 4) by Dr. Thorne.',
        newPriority: 'level_4_standard',
      },
    ],
    status: 'waiting',
    escalationActive: false,
    reassessmentDueMinutes: 120,
  },
];
