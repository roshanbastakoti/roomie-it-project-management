import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth, type Auth } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';

// Values come from .env (Firebase console → Project settings → Your apps → Web app).
// EXPO_PUBLIC_ variables are bundled into the app. That's fine for a Firebase web config:
// it only identifies the project, and the security rules in firestore.rules decide who can read what.
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  throw new Error(
    'Firebase is not set up yet. Fill in the EXPO_PUBLIC_FIREBASE_* values in .env (see .env.example), then restart with `npx expo start --clear`.',
  );
}

// Fast Refresh re-runs this file, so reuse the app and auth instances if they already exist.
const firstLoad = getApps().length === 0;
const app = firstLoad ? initializeApp(firebaseConfig) : getApp();

// Keep people logged in between app launches by saving the session with AsyncStorage.
export const auth: Auth = firstLoad
  ? initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })
  : getAuth(app);

// ignoreUndefinedProperties: optional fields left undefined in a form are skipped instead of
// making the whole write fail.
export const db = firstLoad ? initializeFirestore(app, { ignoreUndefinedProperties: true }) : getFirestore(app);
