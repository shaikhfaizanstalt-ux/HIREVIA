import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const requiredFirebaseEnv = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim(),
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim(),
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim(),
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim(),
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim(),
};

const missingFirebaseEnv = Object.entries(requiredFirebaseEnv)
  .filter(([, value]) => !value)
  .map(([key]) => key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase());

if (missingFirebaseEnv.length > 0) {
  throw new Error(
    `[Hirevia Firebase] Missing Firebase configuration: ${missingFirebaseEnv.join(', ')}. ` +
    'Add the VITE_FIREBASE_* values to your local environment before starting the app.'
  );
}

const firebaseConfig = {
  apiKey: requiredFirebaseEnv.apiKey!,
  authDomain: requiredFirebaseEnv.authDomain!,
  projectId: requiredFirebaseEnv.projectId!,
  storageBucket: requiredFirebaseEnv.storageBucket!,
  messagingSenderId: requiredFirebaseEnv.messagingSenderId!,
  appId: requiredFirebaseEnv.appId!,
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export default app;
