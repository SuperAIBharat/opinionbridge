import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
  User,
  Auth,
} from 'firebase/auth';
import { getFirebaseApp } from './client';
import { getUserProfile, createUserProfile } from './firestore';

export type UserRole = 'patient' | 'provider_member' | 'clinician' | 'administrator';

export interface AppUserProfile {
  user: User | null;
  role: UserRole;
  isSimulatedRole: boolean;
  organizationId?: string;
  displayName?: string;
}

let authInstance: Auth | null = null;
let currentRole: UserRole = 'patient';
let isSimulated = false;
let currentDisplayName: string | undefined;
let simulatedUser: User | null = null;
const roleListeners = new Set<(profile: AppUserProfile) => void>();

export const MOCK_GUEST_USER: User = {
  uid: 'guest-session-local',
  email: 'guest@opinionbridge.local',
  displayName: 'Guest Explorer',
  isAnonymous: true,
  emailVerified: false,
  metadata: {},
  providerData: [],
  refreshToken: '',
  tenantId: null,
  delete: async () => {},
  getIdToken: async () => 'mock-token',
  getIdTokenResult: async () => ({} as any),
  reload: async () => {},
  toJSON: () => ({}),
  phoneNumber: null,
  photoURL: null,
  providerId: 'anonymous',
};

export function getFirebaseAuth(): Auth | null {
  if (authInstance) return authInstance;

  const app = getFirebaseApp(true);
  if (!app) return null;

  try {
    authInstance = getAuth(app);
    return authInstance;
  } catch (err) {
    console.warn('Failed to initialize Firebase Auth:', err);
    return null;
  }
}

/**
 * Maps Firebase Auth error codes to user-friendly messages.
 */
export function getAuthErrorMessage(errorCode: string): string {
  switch (errorCode) {
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/user-not-found':
      return 'No account found with this email. Please create an account.';
    case 'auth/wrong-password':
      return 'Incorrect password. Please try again or use the reset link.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email address. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many failed login attempts. Access has been temporarily paused for your security. Please try again later.';
    case 'auth/network-request-failed':
      return 'Network connection error. Please check your internet connectivity.';
    case 'auth/api-key-not-valid':
    case 'auth/invalid-api-key':
      return 'Firebase Web API Key is missing or invalid. Please check VITE_FIREBASE_API_KEY in your .env.local configuration.';
    default:
      return 'Authentication failed. Please check your input and try again.';
  }
}

/**
 * Signs up a new user with Email and Password, initializes their profile,
 * and saves a non-PHI profile document in Firestore (users/{userId}).
 */
export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string,
  role: UserRole = 'patient'
): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase Authentication is not available. Please verify configuration.');
  }

  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const user = credential.user;

  if (displayName && displayName.trim()) {
    try {
      await updateProfile(user, { displayName: displayName.trim() });
    } catch (err) {
      console.warn('Could not update Firebase user displayName profile:', err);
    }
  }

  // Record user role and metadata in Firestore
  try {
    await createUserProfile(user.uid, {
      email: user.email || email,
      displayName: displayName?.trim() || user.displayName || undefined,
      role,
    });
  } catch (err) {
    console.warn('Could not create Firestore user profile doc (continuing with auth session):', err);
  }

  currentRole = role;
  isSimulated = false;
  currentDisplayName = displayName || user.displayName || undefined;
  notifyProfileListeners(user);

  return user;
}

/**
 * Signs in an existing user with Email and Password.
 */
export async function signInWithEmail(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase Authentication is not available. Please verify configuration.');
  }

  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const user = credential.user;

  // Attempt to load role from Firestore profile
  try {
    const profile = await getUserProfile(user.uid);
    if (profile?.role) {
      currentRole = profile.role;
    }
    if (profile?.displayName) {
      currentDisplayName = profile.displayName;
    }
  } catch (err) {
    console.warn('Could not fetch user profile from Firestore:', err);
  }

  isSimulated = false;
  notifyProfileListeners(user);
  return user;
}

/**
 * Sends a password reset email to the specified address.
 */
export async function sendPasswordReset(email: string): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase Authentication is not available.');
  }

  await sendPasswordResetEmail(auth, email.trim());
}

/**
 * Signs out the currently authenticated user.
 */
export async function signOutUser(): Promise<void> {
  const auth = getFirebaseAuth();
  if (auth) {
    try {
      await firebaseSignOut(auth);
    } catch (err) {
      console.warn('Sign out error:', err);
    }
  }
  currentRole = 'patient';
  isSimulated = false;
  simulatedUser = null;
  currentDisplayName = undefined;
  notifyProfileListeners(null);
}

/**
 * Guest/anonymous sign-in for testing and quick exploration.
 */
export async function signInGuest(role: UserRole = 'patient'): Promise<User | null> {
  const auth = getFirebaseAuth();
  if (!auth) {
    currentRole = role;
    isSimulated = true;
    simulatedUser = MOCK_GUEST_USER;
    notifyProfileListeners(MOCK_GUEST_USER);
    return MOCK_GUEST_USER;
  }

  try {
    const credential = await signInAnonymously(auth);
    currentRole = role;
    isSimulated = false;
    simulatedUser = null;
    notifyProfileListeners(credential.user);
    return credential.user;
  } catch (err) {
    // If anonymous auth is not enabled on the project or API key is pending, fall back to simulated session
    console.warn('Live anonymous sign-in unavailable, falling back to local guest session:', err);
    currentRole = role;
    isSimulated = true;
    simulatedUser = MOCK_GUEST_USER;
    notifyProfileListeners(MOCK_GUEST_USER);
    return MOCK_GUEST_USER;
  }
}

export async function signOutGuest(): Promise<void> {
  return signOutUser();
}

export function setSimulatedRole(role: UserRole): void {
  currentRole = role;
  isSimulated = true;
  const auth = getFirebaseAuth();
  notifyProfileListeners(simulatedUser || auth?.currentUser || null);
}

export function getCurrentProfile(): AppUserProfile {
  const auth = getFirebaseAuth();
  const user = simulatedUser || auth?.currentUser || null;
  return {
    user,
    role: currentRole,
    isSimulatedRole: isSimulated,
    displayName: currentDisplayName || user?.displayName || undefined,
    organizationId: currentRole !== 'patient' ? 'org-synthetic-demo' : undefined,
  };
}

function notifyProfileListeners(user: User | null): void {
  const profile: AppUserProfile = {
    user,
    role: currentRole,
    isSimulatedRole: isSimulated,
    displayName: currentDisplayName || user?.displayName || undefined,
    organizationId: currentRole !== 'patient' ? 'org-synthetic-demo' : undefined,
  };
  roleListeners.forEach((l) => l(profile));
}

export function subscribeToAuthState(callback: (profile: AppUserProfile) => void): () => void {
  roleListeners.add(callback);
  callback(getCurrentProfile());

  const auth = getFirebaseAuth();
  if (!auth) {
    return () => {
      roleListeners.delete(callback);
    };
  }

  const unsubscribe = onAuthStateChanged(auth, async (user) => {
    if (user) {
      try {
        const doc = await getUserProfile(user.uid);
        if (doc?.role) {
          currentRole = doc.role;
        }
        if (doc?.displayName) {
          currentDisplayName = doc.displayName;
        }
      } catch (err) {
        console.warn('Error reading role on auth change:', err);
      }
    } else {
      currentRole = 'patient';
      currentDisplayName = undefined;
    }

    callback({
      user,
      role: currentRole,
      isSimulatedRole: false,
      displayName: currentDisplayName || user?.displayName || undefined,
      organizationId: currentRole !== 'patient' ? 'org-synthetic-demo' : undefined,
    });
  });

  return () => {
    roleListeners.delete(callback);
    unsubscribe();
  };
}
