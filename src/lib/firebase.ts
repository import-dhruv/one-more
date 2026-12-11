import type { Auth, UserCredential } from 'firebase/auth';
import { firebaseConfig, isFirebaseConfigured } from './firebase-config.ts';

// Firebase is optional and disabled unless VITE_FIREBASE_* is configured.
// The SDK is loaded dynamically so it never ships in the initial game bundle.
let authPromise: Promise<Auth | null> | null = null;

export function getFirebaseAuth(): Promise<Auth | null> {
  if (!authPromise) {
    authPromise = (async () => {
      if (!isFirebaseConfigured) return null;
      const { initializeApp, getApps, getApp } = await import('firebase/app');
      const { getAuth } = await import('firebase/auth');
      const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
      return getAuth(app);
    })();
  }
  return authPromise;
}

export async function signInWithGoogle(): Promise<UserCredential> {
  const auth = await getFirebaseAuth();
  if (!auth) throw new Error('Google sign-in is not configured.');
  const { GoogleAuthProvider, signInWithPopup } = await import('firebase/auth');
  return signInWithPopup(auth, new GoogleAuthProvider());
}

export async function logOut(): Promise<void> {
  const auth = await getFirebaseAuth();
  if (!auth) return;
  const { signOut } = await import('firebase/auth');
  await signOut(auth);
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const auth = await getFirebaseAuth();
  if (!auth) throw new Error('Google sign-in is not configured.');
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('User must be signed in.');
  }
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  headers.set('X-Requested-With', 'ONE-MORE');
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers, credentials: 'include' });
}
