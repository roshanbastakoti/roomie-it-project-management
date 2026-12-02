// Firebase ships getReactNativePersistence only in its React Native build of firebase/auth,
// which Metro loads at runtime. TypeScript reads the web typings, so declare it here.
import type { Persistence, ReactNativeAsyncStorage } from 'firebase/auth';

declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: ReactNativeAsyncStorage): Persistence;
}
