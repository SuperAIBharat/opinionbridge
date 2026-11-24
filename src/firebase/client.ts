import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAI, GoogleAIBackend, AI } from 'firebase/ai';
import { getAnalytics, isSupported, Analytics } from 'firebase/analytics';
import { initAppCheck, AppCheckStatus } from './appCheck';

export interface FirebaseConfigStatus {
  isConfigured: boolean;
  hasApiKey: boolean;
  missingKeys: string[];
  projectId: string;
  appId: string;
  authDomain: string;
}

const DEFAULT_PROJECT_ID = 'opinionbridge-443cd';
const DEFAULT_APP_ID = '1:885186002249:web:868a3716645fe838ed2e98';
const DEFAULT_SENDER_ID = '885186002249';
const DEFAULT_AUTH_DOMAIN = `${DEFAULT_PROJECT_ID}.firebaseapp.com`;
const DEFAULT_STORAGE_BUCKET = `${DEFAULT_PROJECT_ID}.firebasestorage.app`;

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAaC0DQ23-xTsBEnhYw-1XncaZZ4ipHnj8',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || DEFAULT_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || DEFAULT_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || DEFAULT_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || DEFAULT_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-216091DN18',
};

export function checkFirebaseConfig(): FirebaseConfigStatus {
  const missingKeys: string[] = [];
  const hasApiKey = Boolean(firebaseConfig.apiKey && firebaseConfig.apiKey !== 'AIzaSy_DEV_PLACEHOLDER_KEY');

  if (!hasApiKey) {
    missingKeys.push('apiKey');
  }

  return {
    isConfigured: hasApiKey,
    hasApiKey,
    missingKeys,
    projectId: firebaseConfig.projectId,
    appId: firebaseConfig.appId,
    authDomain: firebaseConfig.authDomain,
  };
}

let appInstance: FirebaseApp | null = null;
let aiInstance: AI | null = null;
let analyticsInstance: Analytics | null = null;
let appCheckStatus: AppCheckStatus | null = null;

/**
 * Gets or initializes the FirebaseApp instance.
 * Targets project opinionbridge-443cd and appId 1:885186002249:web:868a3716645fe838ed2e98.
 */
export function getFirebaseApp(allowLocalFallback = true): FirebaseApp | null {
  if (appInstance) return appInstance;

  const existingApps = getApps();
  if (existingApps.length > 0) {
    appInstance = existingApps[0];
    return appInstance;
  }

  try {
    appInstance = initializeApp({
      apiKey: firebaseConfig.apiKey,
      authDomain: firebaseConfig.authDomain,
      projectId: firebaseConfig.projectId,
      storageBucket: firebaseConfig.storageBucket,
      messagingSenderId: firebaseConfig.messagingSenderId,
      appId: firebaseConfig.appId,
      ...(firebaseConfig.measurementId ? { measurementId: firebaseConfig.measurementId } : {}),
    });

    if (!appCheckStatus && firebaseConfig.apiKey) {
      appCheckStatus = initAppCheck(appInstance);
    }

    return appInstance;
  } catch (err) {
    if (allowLocalFallback) {
      console.warn('Initializing local fallback FirebaseApp due to error:', err);
      appInstance = initializeApp(
        {
          projectId: DEFAULT_PROJECT_ID,
          apiKey: firebaseConfig.apiKey || 'AIzaSy_DEV_PLACEHOLDER_KEY',
          appId: DEFAULT_APP_ID,
        },
        'opinionbridge-local'
      );
      return appInstance;
    }
    return null;
  }
}

export function getFirebaseAI(): AI | null {
  if (aiInstance) return aiInstance;

  const app = getFirebaseApp(true);
  if (!app) return null;

  try {
    aiInstance = getAI(app, {
      backend: new GoogleAIBackend(),
    });
    return aiInstance;
  } catch (err) {
    console.warn('Failed to initialize Firebase AI service:', err);
    return null;
  }
}

/**
 * Initializes and retrieves Google Analytics for Firebase (GA4F) if supported in the browser.
 * Privacy invariant: Note contents, clinical excerpts, patient corrections, and PHI are strictly never tracked.
 */
export async function getFirebaseAnalytics(): Promise<Analytics | null> {
  if (analyticsInstance) return analyticsInstance;
  if (typeof window === 'undefined') return null;

  const app = getFirebaseApp(false);
  if (!app) return null;

  try {
    const supported = await isSupported();
    if (supported && firebaseConfig.measurementId) {
      analyticsInstance = getAnalytics(app);
      return analyticsInstance;
    }
  } catch (err) {
    console.warn('Firebase Analytics not supported in current environment:', err);
  }
  return null;
}

export function getAppCheckStatus(): AppCheckStatus | null {
  return appCheckStatus;
}
