import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, signInAnonymously, type Auth, type User } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import {
  firebaseConfig,
  isFirebaseConfigured,
  missingFirebaseEnvKeys,
} from '../config/firebaseConfig';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

let app: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;

function createResilientFirestore(firebaseApp: FirebaseApp, databaseId: string): Firestore {
  // 1. Prefer multi-tab IndexedDB persistence for seamless offline sync across tabs
  try {
    return initializeFirestore(
      firebaseApp,
      {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      databaseId
    );
  } catch (multiTabErr) {
    console.warn('Firestore multi-tab cache unavailable; trying single-tab cache.', multiTabErr);
  }

  // 2. Fallback for mobile PWAs / iOS standalone / restricted BroadcastChannel environments
  try {
    return initializeFirestore(
      firebaseApp,
      {
        localCache: persistentLocalCache(),
      },
      databaseId
    );
  } catch (singleTabErr) {
    console.warn('Firestore IndexedDB cache unavailable; falling back to memory cache.', singleTabErr);
  }

  // 3. Final fallback: in-memory Firestore client (still full live cloud sync)
  return getFirestore(firebaseApp, databaseId);
}

if (isFirebaseConfigured) {
  try {
    app = initializeApp({
      apiKey: firebaseConfig.apiKey,
      authDomain: firebaseConfig.authDomain,
      projectId: firebaseConfig.projectId,
      storageBucket: firebaseConfig.storageBucket,
      messagingSenderId: firebaseConfig.messagingSenderId,
      appId: firebaseConfig.appId,
      ...(firebaseConfig.measurementId ? { measurementId: firebaseConfig.measurementId } : {}),
    });

    dbInstance = createResilientFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');
    authInstance = getAuth(app);
  } catch (err) {
    console.error('Firebase initialization failed; falling back to local storage mode.', err);
    app = null;
    dbInstance = null;
    authInstance = null;
  }
}

export const db = dbInstance;
export const auth = authInstance;

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export type FirebaseFallbackReason =
  | 'not_configured'
  | 'anonymous_auth_disabled'
  | 'auth_blocked'
  | 'offline_no_auth';

export interface FirebaseBootResult {
  backend: 'firebase' | 'local';
  user: User | null;
  fallbackReason?: FirebaseFallbackReason;
  errorCode?: string;
}

let bootPromise: Promise<FirebaseBootResult> | null = null;
let bootAttemptId = 0;

async function testConnection(): Promise<void> {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

function classifyAuthError(error: unknown): FirebaseFallbackReason {
  const code = String((error as { code?: string })?.code || '');
  const message = error instanceof Error ? error.message : String(error || '');
  const combined = `${code} ${message}`.toLowerCase();

  if (
    code === 'auth/admin-restricted-operation' ||
    code === 'auth/operation-not-allowed' ||
    code === 'auth/configuration-not-found'
  ) {
    return 'anonymous_auth_disabled';
  }

  if (
    code === 'auth/unauthorized-domain' ||
    code === 'auth/api-key-not-valid' ||
    code === 'auth/invalid-api-key' ||
    code === 'auth/app-not-authorized' ||
    combined.includes('referer') ||
    combined.includes('requests-from-referer') ||
    combined.includes('api_key_http_referrer_blocked')
  ) {
    return 'auth_blocked';
  }

  return 'offline_no_auth';
}

/**
 * Silently authenticates with Firebase Anonymous Auth in the background.
 * If Firebase is not configured or Anonymous Auth fails, resolves gracefully
 * to 'local' fallback mode with an explicit reason so callers can retry or inform the user.
 */
export function ensureFirebaseReady(forceRetry = false): Promise<FirebaseBootResult> {
  if (bootPromise && !forceRetry) return bootPromise;

  const attemptId = ++bootAttemptId;
  bootPromise = (async (): Promise<FirebaseBootResult> => {
    if (!isFirebaseConfigured || !db || !auth) {
      return {
        backend: 'local',
        user: null,
        fallbackReason: 'not_configured',
        errorCode:
          missingFirebaseEnvKeys.length > 0
            ? missingFirebaseEnvKeys.join(', ')
            : 'firebase_init_failed',
      };
    }

    // Run startup connection check in parallel without blocking boot
    void testConnection();

    // Wait briefly for existing persisted auth session before signing in anonymously
    const existingUser = await new Promise<User | null>((resolve) => {
      let settled = false;
      const unsub = auth.onAuthStateChanged((u) => {
        if (!settled) {
          settled = true;
          unsub();
          resolve(u);
        }
      });
      setTimeout(() => {
        if (!settled) {
          settled = true;
          unsub();
          resolve(auth.currentUser);
        }
      }, 2000);
    });

    if (existingUser) {
      return { backend: 'firebase', user: existingUser };
    }

    try {
      const cred = await signInAnonymously(auth);
      return { backend: 'firebase', user: cred.user };
    } catch (error: unknown) {
      const fallbackReason = classifyAuthError(error);
      const rawCode = String((error as { code?: string })?.code || '');
      const errorCode =
        rawCode || (error instanceof Error ? error.message.slice(0, 80) : 'auth_error');
      console.error('Firebase Anonymous Auth failed:', fallbackReason, errorCode, error);
      // Allow subsequent retries when transient network failure occurred
      if (fallbackReason === 'offline_no_auth' && bootAttemptId === attemptId) {
        bootPromise = null;
      }
      return { backend: 'local', user: null, fallbackReason, errorCode };
    }
  })();

  return bootPromise;
}
