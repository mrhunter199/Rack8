export interface AppFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId: string;
  measurementId?: string;
}

function readEnv(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Central Firebase Web App configuration sourced exclusively from Vite
 * environment variables (`import.meta.env.VITE_FIREBASE_*`).
 *
 * Leave VITE_FIREBASE_API_KEY / VITE_FIREBASE_PROJECT_ID empty to run in
 * isolated LocalStorage Demo mode.
 */
export const firebaseConfig: AppFirebaseConfig = {
  apiKey: readEnv(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: readEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: readEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: readEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: readEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: readEnv(import.meta.env.VITE_FIREBASE_APP_ID),
  firestoreDatabaseId: readEnv(import.meta.env.VITE_FIREBASE_DATABASE_ID) || '(default)',
  measurementId: readEnv(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID),
};

const PLACEHOLDER_VALUES = new Set([
  '',
  'YOUR_PROJECT_ID',
  'remixed-project-id',
  'YOUR_API_KEY',
  'YOUR_APP_ID',
]);

export const missingFirebaseEnvKeys: string[] = [
  ...(!firebaseConfig.apiKey || PLACEHOLDER_VALUES.has(firebaseConfig.apiKey)
    ? ['VITE_FIREBASE_API_KEY']
    : []),
  ...(!firebaseConfig.projectId || PLACEHOLDER_VALUES.has(firebaseConfig.projectId)
    ? ['VITE_FIREBASE_PROJECT_ID']
    : []),
  ...(!firebaseConfig.appId || PLACEHOLDER_VALUES.has(firebaseConfig.appId)
    ? ['VITE_FIREBASE_APP_ID']
    : []),
];

export const isFirebaseConfigured = missingFirebaseEnvKeys.length === 0;
