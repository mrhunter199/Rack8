import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, signInAnonymously, type Auth, type User } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import { firebaseConfig, isFirebaseConfigured } from '../config/firebaseConfig';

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

    dbInstance = initializeFirestore(
      app,
      {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      firebaseConfig.firestoreDatabaseId || '(default)'
    );

    authInstance = getAuth(app);
  } catch (err) {
    console.warn('Firebase initialization failed; falling back to local storage mode.', err);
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

export interface FirebaseBootResult {
  backend: 'firebase' | 'local';
  user: User | null;
  fallbackReason?: 'not_configured' | 'anonymous_auth_disabled' | 'offline_no_auth';
}

let bootPromise: Promise<FirebaseBootResult> | null = null;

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

/**
 * Silently authenticates with Firebase Anonymous Auth in the background.
 * If Firebase is not configured or Anonymous Auth is not enabled on the project,
 * resolves gracefully to 'local' fallback mode so the app remains fully usable.
 */
export function ensureFirebaseReady(): Promise<FirebaseBootResult> {
  if (bootPromise) return bootPromise;

  bootPromise = (async (): Promise<FirebaseBootResult> => {
    if (!isFirebaseConfigured || !db || !auth) {
      return { backend: 'local', user: null, fallbackReason: 'not_configured' };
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
      }, 1500);
    });

    if (existingUser) {
      return { backend: 'firebase', user: existingUser };
    }

    try {
      const cred = await signInAnonymously(auth);
      return { backend: 'firebase', user: cred.user };
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code || '';
      if (
        code === 'auth/admin-restricted-operation' ||
        code === 'auth/operation-not-allowed' ||
        code === 'auth/configuration-not-found'
      ) {
        return { backend: 'local', user: null, fallbackReason: 'anonymous_auth_disabled' };
      }
      return { backend: 'local', user: null, fallbackReason: 'offline_no_auth' };
    }
  })();

  return bootPromise;
}
