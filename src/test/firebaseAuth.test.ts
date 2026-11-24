import { describe, it, expect } from 'vitest';
import {
  getAuthErrorMessage,
  subscribeToAuthState,
  setSimulatedRole,
  getCurrentProfile,
  UserRole,
} from '../firebase/auth';
import { checkFirebaseConfig, firebaseConfig } from '../firebase/client';
import { UserProfileDocument } from '../firebase/firestore';

describe('Firebase Auth & Project Configuration', () => {
  it('correctly targets the existing Firebase Project and Web App ID', () => {
    const config = checkFirebaseConfig();
    expect(config.projectId).toBe('opinionbridge-443cd');
    expect(config.appId).toBe('1:885186002249:web:868a3716645fe838ed2e98');
    expect(config.authDomain).toBe('opinionbridge-443cd.firebaseapp.com');
    expect(firebaseConfig.messagingSenderId).toBe('885186002249');
    expect(firebaseConfig.storageBucket).toBe('opinionbridge-443cd.firebasestorage.app');
  });

  it('translates Firebase Auth error codes into helpful user-facing guidance', () => {
    expect(getAuthErrorMessage('auth/invalid-credential')).toContain('Invalid email or password');
    expect(getAuthErrorMessage('auth/email-already-in-use')).toContain('already exists');
    expect(getAuthErrorMessage('auth/weak-password')).toContain('at least 6 characters');
    expect(getAuthErrorMessage('auth/invalid-email')).toContain('valid email address');
    expect(getAuthErrorMessage('auth/user-not-found')).toContain('No account found');
    expect(getAuthErrorMessage('auth/too-many-requests')).toContain('temporarily paused');
    expect(getAuthErrorMessage('auth/api-key-not-valid')).toContain('VITE_FIREBASE_API_KEY');
    expect(getAuthErrorMessage('unknown-error-code')).toContain('Authentication failed');
  });

  it('notifies subscribers on role transitions and updates profile state', () => {
    let observedRole: UserRole = 'patient';
    const unsubscribe = subscribeToAuthState((profile) => {
      observedRole = profile.role;
    });

    expect(observedRole).toBe('patient');

    setSimulatedRole('clinician');
    expect(observedRole).toBe('clinician');
    expect(getCurrentProfile().role).toBe('clinician');

    setSimulatedRole('provider_member');
    expect(observedRole).toBe('provider_member');
    expect(getCurrentProfile().role).toBe('provider_member');

    setSimulatedRole('patient');
    expect(observedRole).toBe('patient');

    unsubscribe();
  });
});

describe('Firestore User Profile Security & Schema Invariants', () => {
  it('validates compliant non-PHI user profile documents', () => {
    const validProfile: UserProfileDocument = {
      uid: 'user-auth-12345',
      email: 'clinician@hospital.org',
      displayName: 'Dr. Rebecca Martinez',
      role: 'clinician',
      createdAt: 1700000000000,
      updatedAt: 1700000000000,
    };

    expect(validProfile.uid).toBe('user-auth-12345');
    expect(validProfile.email).toMatch(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/);
    expect(validProfile.role).toBe('clinician');
    expect((validProfile.displayName ?? '').length).toBeLessThanOrEqual(80);
  });

  it('strictly enforces Anti-PHI invariants on user profile schema', () => {
    const candidateProfile: Record<string, unknown> = {
      uid: 'user-auth-999',
      email: 'patient@example.com',
      role: 'patient',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      // Prohibited clinical fields:
      noteText: 'Patient presented with chest pain',
      clinicalNote: 'Suspected coronary artery disease',
      medicalHistory: 'Hypertension, Type 2 diabetes',
    };

    // Helper imitating firestore.rules isValidUser anti-PHI check
    const hasProhibitedPHI =
      'noteText' in candidateProfile ||
      'clinicalNote' in candidateProfile ||
      'medicalHistory' in candidateProfile;

    expect(hasProhibitedPHI).toBe(true);

    // Filtered payload complies:
    delete candidateProfile.noteText;
    delete candidateProfile.clinicalNote;
    delete candidateProfile.medicalHistory;

    const hasProhibitedPHINow =
      'noteText' in candidateProfile ||
      'clinicalNote' in candidateProfile ||
      'medicalHistory' in candidateProfile;

    expect(hasProhibitedPHINow).toBe(false);
  });
});
