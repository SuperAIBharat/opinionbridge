/**
 * OpinionBridge Zero-Knowledge E2EE Cloud Synchronization Service
 *
 * Synchronizes client-encrypted consultation data with private Firestore collections.
 * - Encrypts all note payloads on the client using AES-GCM-256 before network dispatch.
 * - Stores only ciphertext, salt, and IV in Firestore (users/{userId}/encrypted_sessions).
 * - Enforces zero-knowledge: The cloud database never stores or sees plaintext health notes.
 */

import { doc, setDoc, getDoc, Firestore } from 'firebase/firestore';
import { getFirebaseFirestore } from './firestore';
import { encryptClientData, decryptClientData, EncryptedPayload } from '../privacy/cryptoE2EE';
import { Statement, Comparison } from '../ai/schemas';

export interface PatientSessionData {
  noteA: string;
  noteB: string;
  noteADate?: string;
  noteBDate?: string;
  statements: Statement[];
  comparisons: Comparison[];
  updatedAt: number;
}

export interface CloudSyncRecord {
  userId: string;
  sessionId: string;
  encryptedPayload: EncryptedPayload;
  syncedAt: number;
}

/**
 * Encrypts and syncs a patient session to private Firestore collection.
 */
export async function syncSessionToCloudE2EE(params: {
  userId: string;
  sessionId: string;
  sessionData: PatientSessionData;
  passphrase: string;
  firestoreOverride?: Firestore;
}): Promise<CloudSyncRecord> {
  const db = params.firestoreOverride || getFirebaseFirestore();
  if (!db) {
    throw new Error('Firestore is not initialized. Please ensure network connectivity.');
  }

  // 1. Encrypt session data locally on client
  const encrypted = await encryptClientData(params.sessionData, params.passphrase);

  const record: CloudSyncRecord = {
    userId: params.userId,
    sessionId: params.sessionId,
    encryptedPayload: encrypted,
    syncedAt: Date.now(),
  };

  // 2. Persist only encrypted ciphertext to Firestore
  const docRef = doc(db, 'users', params.userId, 'encrypted_sessions', params.sessionId);
  await setDoc(docRef, record, { merge: true });

  return record;
}

/**
 * Retrieves and decrypts a patient session from private Firestore collection.
 */
export async function fetchAndDecryptSessionFromCloud(params: {
  userId: string;
  sessionId: string;
  passphrase: string;
  firestoreOverride?: Firestore;
}): Promise<PatientSessionData> {
  const db = params.firestoreOverride || getFirebaseFirestore();
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }

  const docRef = doc(db, 'users', params.userId, 'encrypted_sessions', params.sessionId);
  const snap = await getDoc(docRef);

  if (!snap.exists()) {
    throw new Error(`Encrypted session ${params.sessionId} not found.`);
  }

  const record = snap.data() as CloudSyncRecord;

  // 3. Decrypt on client using user's passphrase
  const decrypted = await decryptClientData<PatientSessionData>(
    record.encryptedPayload,
    params.passphrase
  );

  return decrypted;
}
