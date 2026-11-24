import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  Firestore,
} from 'firebase/firestore';
import { getFirebaseApp } from './client';
import { UserRole } from './auth';

let firestoreInstance: Firestore | null = null;

export const ALLOWED_SYNTHETIC_FIXTURE_IDS = [
  'cardiology-demo-v1',
  'cardiology-synthetic-2',
] as const;

export type AllowedFixtureId = (typeof ALLOWED_SYNTHETIC_FIXTURE_IDS)[number];

export interface SavedDemoRecord {
  id: string;
  fixtureId: AllowedFixtureId;
  title: string;
  savedAt: number;
  preferences: {
    defaultTimelineView: boolean;
  };
}

export interface UserProfileDocument {
  uid: string;
  email: string;
  displayName?: string;
  role: UserRole;
  createdAt: number;
  updatedAt: number;
}

export function getFirebaseFirestore(): Firestore | null {
  if (firestoreInstance) return firestoreInstance;

  const app = getFirebaseApp(true);
  if (!app) return null;

  try {
    firestoreInstance = getFirestore(app);
    return firestoreInstance;
  } catch (err) {
    console.warn('Failed to get Firestore instance:', err);
    return null;
  }
}

/**
 * Retrieves the user profile document from Firestore (users/{userId}).
 */
export async function getUserProfile(userId: string): Promise<UserProfileDocument | null> {
  if (!userId) return null;
  const db = getFirebaseFirestore();
  if (!db) return null;

  try {
    const docRef = doc(db, 'users', userId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return snap.data() as UserProfileDocument;
  } catch (err) {
    console.warn('Could not fetch user profile from Firestore:', err);
    return null;
  }
}

/**
 * Creates a new user profile document in Firestore (users/{userId}).
 * Anti-PHI invariant: Rejects any attempt to store clinical note text, diagnosis, or health records.
 */
export async function createUserProfile(
  userId: string,
  data: {
    email: string;
    displayName?: string;
    role: UserRole;
  }
): Promise<void> {
  if (!userId) throw new Error('User ID is required to create a profile.');
  const db = getFirebaseFirestore();
  if (!db) throw new Error('Firestore is not initialized.');

  const docRef = doc(db, 'users', userId);
  const now = Date.now();

  const payload: UserProfileDocument = {
    uid: userId,
    email: data.email.trim().toLowerCase(),
    displayName: data.displayName ? data.displayName.slice(0, 80) : undefined,
    role: data.role,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(docRef, payload);
}

/**
 * Updates an existing user profile document in Firestore.
 */
export async function updateUserProfile(
  userId: string,
  data: {
    displayName?: string;
  }
): Promise<void> {
  if (!userId) throw new Error('User ID is required to update profile.');
  const db = getFirebaseFirestore();
  if (!db) throw new Error('Firestore is not initialized.');

  const docRef = doc(db, 'users', userId);
  await updateDoc(docRef, {
    ...(data.displayName !== undefined ? { displayName: data.displayName.slice(0, 80) } : {}),
    updatedAt: Date.now(),
  });
}

const inMemorySavedDemos = new Map<string, SavedDemoRecord[]>();

/**
 * Saves an approved synthetic fixture ID to the user's owner-scoped savedDemos subcollection.
 *
 * Strict Privacy Rule:
 * Rejects any attempt to store notes, excerpts, prompts, questions, or patient data.
 */
export async function saveSyntheticDemo(
  userId: string,
  fixtureId: string,
  title: string,
  preferences = { defaultTimelineView: true }
): Promise<string> {
  if (!userId) {
    throw new Error('User authentication required to save to workspace.');
  }

  // Strict allowlist validation
  if (!ALLOWED_SYNTHETIC_FIXTURE_IDS.includes(fixtureId as AllowedFixtureId)) {
    throw new Error(
      `Invalid fixture ID: "${fixtureId}". Only approved synthetic fixtures may be saved in Firestore.`
    );
  }

  const demoId = `demo-${Date.now()}`;
  const record: SavedDemoRecord = {
    id: demoId,
    fixtureId: fixtureId as AllowedFixtureId,
    title: title.slice(0, 80),
    savedAt: Date.now(),
    preferences,
  };

  const db = getFirebaseFirestore();
  if (db && !userId.startsWith('guest-')) {
    try {
      const docRef = doc(db, 'users', userId, 'savedDemos', demoId);
      await setDoc(docRef, {
        fixtureId: record.fixtureId,
        title: record.title,
        savedAt: record.savedAt,
        preferences: record.preferences,
      });
      return demoId;
    } catch (err) {
      console.warn('Firestore write failed, falling back to local session store:', err);
    }
  }

  const currentList = inMemorySavedDemos.get(userId) || [];
  currentList.unshift(record);
  inMemorySavedDemos.set(userId, currentList);
  return demoId;
}

export async function listSavedDemos(userId: string): Promise<SavedDemoRecord[]> {
  if (!userId) return [];
  const db = getFirebaseFirestore();
  if (db && !userId.startsWith('guest-')) {
    try {
      const colRef = collection(db, 'users', userId, 'savedDemos');
      const snapshot = await getDocs(colRef);
      if (!snapshot.empty) {
        return snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SavedDemoRecord, 'id'>),
        }));
      }
    } catch (err) {
      console.warn('Could not list saved demos from Firestore:', err);
    }
  }

  return inMemorySavedDemos.get(userId) || [];
}

export async function deleteSavedDemo(userId: string, demoId: string): Promise<void> {
  if (!userId || !demoId) return;
  const db = getFirebaseFirestore();
  if (db && !userId.startsWith('guest-')) {
    try {
      const docRef = doc(db, 'users', userId, 'savedDemos', demoId);
      await deleteDoc(docRef);
    } catch (err) {
      console.warn('Firestore delete failed:', err);
    }
  }

  const currentList = inMemorySavedDemos.get(userId) || [];
  inMemorySavedDemos.set(userId, currentList.filter((d) => d.id !== demoId));
}
