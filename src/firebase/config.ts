import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Environment variables configured for compatibility with React (Vite/CRA) and Next.js.
const getEnvValue = (key: string): string => {
  // Check Node environment
  if (typeof process !== 'undefined' && process.env) {
    if (process.env[key]) return process.env[key] as string;
    if (process.env[`NEXT_PUBLIC_${key}`]) return process.env[`NEXT_PUBLIC_${key}`] as string;
    if (process.env[`REACT_APP_${key}`]) return process.env[`REACT_APP_${key}`] as string;
  }
  // Check Vite environment
  const metaEnv = (import.meta as any).env;
  if (metaEnv) {
    if (metaEnv[`VITE_${key}`]) return metaEnv[`VITE_${key}`] as string;
    if (metaEnv[key]) return metaEnv[key] as string;
  }
  return '';
};

const apiKeyValue = getEnvValue('FIREBASE_API_KEY');
const isConfigured = !!apiKeyValue;

const firebaseConfig = isConfigured ? {
  apiKey: apiKeyValue,
  authDomain: getEnvValue('FIREBASE_AUTH_DOMAIN'),
  projectId: getEnvValue('FIREBASE_PROJECT_ID'),
  storageBucket: getEnvValue('FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: getEnvValue('FIREBASE_MESSAGING_SENDER_ID'),
  appId: getEnvValue('FIREBASE_APP_ID'),
} : {
  // Safe mock configuration so Firebase SDK initializes without crashing on local load
  apiKey: 'mock-api-key-for-local-development',
  authDomain: 'mock-auth-domain',
  projectId: 'mock-project-id',
  storageBucket: 'mock-storage-bucket',
  messagingSenderId: 'mock-sender-id',
  appId: 'mock-app-id',
};

// Initialize Firebase (Safe for Next.js SSR/ISR environments)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
export default app;
