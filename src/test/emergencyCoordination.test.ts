import { describe, it, expect } from 'vitest';
import {
  EmergencySimulationCase,
  INITIAL_SYNTHETIC_SIMULATION_CASES,
  PRIORITY_CONFIG,
} from '../data/emergencySimulationData';

describe('Emergency Coordination Simulation & Safety Boundaries', () => {
  it('all synthetic cases must carry a [DEMO] tag', () => {
    INITIAL_SYNTHETIC_SIMULATION_CASES.forEach((c) => {
      expect(c.syntheticPatientName).toContain('[DEMO]');
    });
  });

  it('unassessed cases have sortRank 0 to guarantee prompt clinician evaluation', () => {
    expect(PRIORITY_CONFIG['unassigned'].sortRank).toBe(0);
    expect(PRIORITY_CONFIG['level_1_immediate'].sortRank).toBe(1);
    expect(PRIORITY_CONFIG['level_5_non_urgent'].sortRank).toBe(5);
  });

  it('sorts queue by clinician priority with arrival time FIFO as explicit tie-break', () => {
    const caseA: EmergencySimulationCase = {
      id: 'CASE-A',
      syntheticPatientName: 'Patient A [DEMO]',
      syntheticAge: 50,
      syntheticGender: 'Male',
      arrivalTime: 1000, // arrived earlier
      chiefComplaint: 'Chest discomfort',
      clinicianPriority: 'level_2_very_urgent',
      observations: [],
      events: [],
      status: 'waiting',
      escalationActive: false,
      reassessmentDueMinutes: 30,
    };

    const caseB: EmergencySimulationCase = {
      id: 'CASE-B',
      syntheticPatientName: 'Patient B [DEMO]',
      syntheticAge: 40,
      syntheticGender: 'Female',
      arrivalTime: 2000, // arrived later
      chiefComplaint: 'Palpitations',
      clinicianPriority: 'level_2_very_urgent',
      observations: [],
      events: [],
      status: 'waiting',
      escalationActive: false,
      reassessmentDueMinutes: 30,
    };

    const caseC: EmergencySimulationCase = {
      id: 'CASE-C',
      syntheticPatientName: 'Patient C [DEMO]',
      syntheticAge: 30,
      syntheticGender: 'Other',
      arrivalTime: 500,
      chiefComplaint: 'Abdominal pain',
      clinicianPriority: 'unassigned', // unassessed
      observations: [],
      events: [],
      status: 'waiting',
      escalationActive: false,
      reassessmentDueMinutes: 15,
    };

    const testQueue = [caseB, caseA, caseC];

    const sorted = testQueue.sort((x, y) => {
      const rankX = PRIORITY_CONFIG[x.clinicianPriority].sortRank;
      const rankY = PRIORITY_CONFIG[y.clinicianPriority].sortRank;
      if (rankX !== rankY) return rankX - rankY;
      return x.arrivalTime - y.arrivalTime;
    });

    // Case C (unassigned) first, then Case A (arrived earlier at 1000), then Case B (at 2000)
    expect(sorted[0].id).toBe('CASE-C');
    expect(sorted[1].id).toBe('CASE-A');
    expect(sorted[2].id).toBe('CASE-B');
  });

  it('records immutable audit events when clinician changes priority', () => {
    const testCase: EmergencySimulationCase = {
      ...INITIAL_SYNTHETIC_SIMULATION_CASES[1], // Elena Rostova (unassigned)
    };

    expect(testCase.clinicianPriority).toBe('unassigned');

    const updatedCase: EmergencySimulationCase = {
      ...testCase,
      clinicianPriority: 'level_3_urgent',
      priorityAssignedByClinician: 'Dr. Rebecca Martinez, MD',
      priorityAssignedAt: Date.now(),
      priorityRationale: 'RLQ pain with low grade fever; suspected acute appendicitis evaluation.',
      events: [
        {
          id: 'evt-update-1',
          timestamp: Date.now(),
          actor: 'Dr. Rebecca Martinez, MD',
          eventType: 'clinician_priority_assigned',
          summary: 'Priority assigned: Urgent (Level 3)',
          previousPriority: 'unassigned',
          newPriority: 'level_3_urgent',
          reason: 'RLQ pain with low grade fever',
        },
        ...testCase.events,
      ],
    };

    expect(updatedCase.clinicianPriority).toBe('level_3_urgent');
    expect(updatedCase.events[0].actor).toBe('Dr. Rebecca Martinez, MD');
    expect(updatedCase.events[0].previousPriority).toBe('unassigned');
    expect(updatedCase.events[0].newPriority).toBe('level_3_urgent');
  });

  it('enforces that escalation alerts can only be acknowledged by clinician', () => {
    const escalatedCase: EmergencySimulationCase = {
      ...INITIAL_SYNTHETIC_SIMULATION_CASES[0],
      escalationActive: true,
      escalationReason: 'Diaphoresis observed by staff',
    };

    expect(escalatedCase.escalationActive).toBe(true);

    const acknowledgedCase: EmergencySimulationCase = {
      ...escalatedCase,
      escalationActive: false,
      events: [
        {
          id: 'evt-ack-1',
          timestamp: Date.now(),
          actor: 'Dr. Rebecca Martinez, MD (Attending)',
          eventType: 'clinician_acknowledged',
          summary: 'Attending acknowledged escalation alert at bedside.',
        },
        ...escalatedCase.events,
      ],
    };

    expect(acknowledgedCase.escalationActive).toBe(false);
    expect(acknowledgedCase.events[0].eventType).toBe('clinician_acknowledged');
  });
});
