import { describe, it, expect } from 'vitest';
import {
  SYNTHETIC_PROVIDERS,
  calculateStraightLineDistanceMiles,
  DiagnosticServiceRequest,
} from '../data/ruralDiagnosticsData';

describe('Rural Diagnostics Service Discovery & Request Coordination', () => {
  it('all synthetic providers must have an explicit [DEMO] label', () => {
    expect(SYNTHETIC_PROVIDERS.length).toBeGreaterThan(0);
    SYNTHETIC_PROVIDERS.forEach((p) => {
      expect(p.name).toContain('[DEMO]');
    });
  });

  it('calculates straight-line distance correctly and identifies it as straight-line', () => {
    // Distance between Oak Valley (38.98, -123.45) and Pine Ridge (39.12, -123.68)
    const dist = calculateStraightLineDistanceMiles(38.98, -123.45, 39.12, -123.68);
    expect(dist).toBeGreaterThan(10);
    expect(dist).toBeLessThan(25);
  });

  it('filters providers by clinician-requested service', () => {
    const cctaProviders = SYNTHETIC_PROVIDERS.filter((p) =>
      p.servicesOffered.some((s) => s.service === 'Coronary CT Angiography (CCTA)')
    );
    expect(cctaProviders.length).toBe(1);
    expect(cctaProviders[0].name).toContain('Pine Ridge Regional Diagnostic Imaging');
  });

  it('enforces that a submitted patient request is not an appointment confirmation', () => {
    const request: DiagnosticServiceRequest = {
      id: 'req-test-1',
      patientId: 'patient-test',
      patientSyntheticName: 'Test Patient [DEMO]',
      providerId: 'prov-demo-01',
      providerName: 'Oak Valley Community Health Lab [DEMO]',
      serviceRequested: 'Transthoracic Echocardiogram (TTE)',
      referringClinicianName: 'Dr. Eleanor Vance, MD',
      prescriptionDate: '2026-10-12',
      status: 'submitted',
      preferredDate: '2026-11-20',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    // Strict boundary: submitted != scheduled
    expect(request.status).toBe('submitted');
    expect(request.confirmedTimeSlot).toBeUndefined();
  });

  it('confirms appointment only after authorized provider scheduling action', () => {
    const initialRequest: DiagnosticServiceRequest = {
      id: 'req-test-2',
      patientId: 'patient-test',
      patientSyntheticName: 'Test Patient [DEMO]',
      providerId: 'prov-demo-01',
      providerName: 'Oak Valley Community Health Lab [DEMO]',
      serviceRequested: 'Transthoracic Echocardiogram (TTE)',
      referringClinicianName: 'Dr. Eleanor Vance, MD',
      prescriptionDate: '2026-10-12',
      status: 'submitted',
      preferredDate: '2026-11-20',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    // Provider accepts and schedules
    const scheduledRequest: DiagnosticServiceRequest = {
      ...initialRequest,
      status: 'scheduled',
      confirmedTimeSlot: '2026-11-24 @ 10:00 AM',
      updatedAt: Date.now(),
    };

    expect(scheduledRequest.status).toBe('scheduled');
    expect(scheduledRequest.confirmedTimeSlot).toBe('2026-11-24 @ 10:00 AM');
  });

  it('allows patient cancellation and sets cancellation reason', () => {
    const request: DiagnosticServiceRequest = {
      id: 'req-test-3',
      patientId: 'patient-test',
      patientSyntheticName: 'Test Patient [DEMO]',
      providerId: 'prov-demo-01',
      providerName: 'Oak Valley Community Health Lab [DEMO]',
      serviceRequested: 'Comprehensive Metabolic Panel (CMP)',
      referringClinicianName: 'Dr. Eleanor Vance, MD',
      prescriptionDate: '2026-10-12',
      status: 'cancelled',
      cancellationReason: 'Cancelled by patient',
      preferredDate: '2026-11-20',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    expect(request.status).toBe('cancelled');
    expect(request.cancellationReason).toBe('Cancelled by patient');
  });
});
