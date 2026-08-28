import { initializeApp, getApps, getApp } from 'firebase/app';
import type { FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy
} from 'firebase/firestore';
import type { Firestore } from 'firebase/firestore';
import {
  getAuth,
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  setPersistence,
  browserLocalPersistence
} from 'firebase/auth';
import type { Auth, User } from 'firebase/auth';
import type { SleepSession, ActiveSleepState, FirebaseConfig, UserSettings } from '../types/sleep';

const FIREBASE_STORAGE_CONFIG_KEY = 'eepy_firebase_config_v1';

// Check if env vars are present or local storage has config
export const getStoredFirebaseConfig = (): FirebaseConfig | null => {
  // Check env vars first
  if (
    import.meta.env.VITE_FIREBASE_API_KEY &&
    import.meta.env.VITE_FIREBASE_PROJECT_ID
  ) {
    return {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebaseapp.com`,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.appspot.com`,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
      appId: import.meta.env.VITE_FIREBASE_APP_ID || ''
    };
  }

  // Check localStorage
  const saved = localStorage.getItem(FIREBASE_STORAGE_CONFIG_KEY);
  if (saved) {
    try {
      return JSON.parse(saved) as FirebaseConfig;
    } catch {
      return null;
    }
  }

  return null;
};

export const saveStoredFirebaseConfig = (config: FirebaseConfig | null) => {
  if (config) {
    localStorage.setItem(FIREBASE_STORAGE_CONFIG_KEY, JSON.stringify(config));
  } else {
    localStorage.removeItem(FIREBASE_STORAGE_CONFIG_KEY);
  }
};

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;

export const initFirebase = (customConfig?: FirebaseConfig): { app: FirebaseApp; db: Firestore; auth: Auth } | null => {
  const config = customConfig || getStoredFirebaseConfig();
  if (!config || !config.apiKey || !config.projectId) {
    return null;
  }

  try {
    if (!getApps().length) {
      app = initializeApp(config);
    } else {
      app = getApp();
    }

    db = getFirestore(app);
    auth = getAuth(app);
    // Explicitly set permanent browser storage persistence (localStorage / IndexedDB)
    setPersistence(auth, browserLocalPersistence).catch(err => {
      console.warn('Could not set auth persistence:', err);
    });

    return { app, db, auth };
  } catch (err) {
    console.error('Failed to initialize Firebase:', err);
    return null;
  }
};

// Auth helpers
export const subscribeAuth = (callback: (user: User | null) => void) => {
  if (!auth) {
    const initialized = initFirebase();
    if (!initialized) {
      callback(null);
      return () => {};
    }
  }

  // Ensure redirect results are processed
  getRedirectResult(auth!).catch(err => {
    console.error('Redirect sign-in error:', err);
  });

  return onAuthStateChanged(auth!, callback);
};

export const signInAsGuest = async (): Promise<User> => {
  if (!auth) {
    const initialized = initFirebase();
    if (!initialized) throw new Error('Firebase is not configured');
  }
  const result = await signInAnonymously(auth!);
  return result.user;
};

export const signInWithEmail = async (email: string, pass: string): Promise<User> => {
  if (!auth) {
    const initialized = initFirebase();
    if (!initialized) throw new Error('Firebase is not configured');
  }
  const result = await signInWithEmailAndPassword(auth!, email, pass);
  return result.user;
};

export const signUpWithEmail = async (email: string, pass: string): Promise<User> => {
  if (!auth) {
    const initialized = initFirebase();
    if (!initialized) throw new Error('Firebase is not configured');
  }
  const result = await createUserWithEmailAndPassword(auth!, email, pass);
  return result.user;
};

export const signInWithGoogle = async (): Promise<User | void> => {
  if (!auth) {
    const initialized = initFirebase();
    if (!initialized) throw new Error('Firebase is not configured');
  }
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth!, provider);
    return result.user;
  } catch (err: unknown) {
    const error = err as { code?: string; message?: string };
    if (
      error?.code === 'auth/popup-blocked' ||
      error?.code === 'auth/cancelled-popup-request' ||
      error?.message?.includes('popup-blocked')
    ) {
      console.warn('Popup blocked, falling back to redirect sign-in...');
      await signInWithRedirect(auth!, provider);
      return;
    }
    throw err;
  }
};

export const logoutUser = async (): Promise<void> => {
  if (auth) {
    await signOut(auth);
  }
};

// Firestore Sleep Sessions
export const subscribeFirestoreSessions = (
  userId: string,
  onUpdate: (sessions: SleepSession[]) => void,
  onError?: (error: Error) => void
) => {
  if (!db) {
    const initialized = initFirebase();
    if (!initialized) return () => {};
  }

  const sessionsRef = collection(db!, 'users', userId, 'sleep_sessions');
  const q = query(sessionsRef, orderBy('startTime', 'desc'));

  return onSnapshot(
    q,
    snapshot => {
      const sessions: SleepSession[] = [];
      snapshot.forEach(docSnap => {
        sessions.push(docSnap.data() as SleepSession);
      });
      onUpdate(sessions);
    },
    err => {
      console.error('Firestore subscription error:', err);
      if (onError) onError(err);
    }
  );
};

export const saveFirestoreSession = async (userId: string, session: SleepSession): Promise<void> => {
  if (!db) {
    const initialized = initFirebase();
    if (!initialized) throw new Error('Firebase is not configured');
  }
  const sessionDocRef = doc(db!, 'users', userId, 'sleep_sessions', session.id);
  await setDoc(sessionDocRef, session);
};

export const deleteFirestoreSession = async (userId: string, sessionId: string): Promise<void> => {
  if (!db) {
    const initialized = initFirebase();
    if (!initialized) throw new Error('Firebase is not configured');
  }
  const sessionDocRef = doc(db!, 'users', userId, 'sleep_sessions', sessionId);
  await deleteDoc(sessionDocRef);
};

export const syncAllLocalToFirestore = async (userId: string, sessions: SleepSession[]): Promise<number> => {
  if (!db) {
    const initialized = initFirebase();
    if (!initialized) throw new Error('Firebase is not configured');
  }

  let count = 0;
  for (const session of sessions) {
    const sessionDocRef = doc(db!, 'users', userId, 'sleep_sessions', session.id);
    await setDoc(sessionDocRef, session);
    count++;
  }
  return count;
};

// Active Sleep State in Cloud (so live stopwatch syncs across devices!)
export const saveFirestoreActiveSleep = async (userId: string, state: ActiveSleepState): Promise<void> => {
  if (!db) return;
  const activeDocRef = doc(db, 'users', userId, 'state', 'active_sleep');
  await setDoc(activeDocRef, state);
};

export const subscribeFirestoreActiveSleep = (
  userId: string,
  onUpdate: (state: ActiveSleepState) => void
) => {
  if (!db) return () => {};
  const activeDocRef = doc(db, 'users', userId, 'state', 'active_sleep');
  return onSnapshot(activeDocRef, docSnap => {
    if (docSnap.exists()) {
      onUpdate(docSnap.data() as ActiveSleepState);
    }
  });
};

// User Settings in Cloud
export const saveFirestoreSettings = async (userId: string, settings: UserSettings): Promise<void> => {
  if (!db) return;
  const settingsDocRef = doc(db, 'users', userId, 'state', 'settings');
  await setDoc(settingsDocRef, settings, { merge: true });
};

export const subscribeFirestoreSettings = (
  userId: string,
  onUpdate: (settings: UserSettings) => void
) => {
  if (!db) return () => {};
  const settingsDocRef = doc(db, 'users', userId, 'state', 'settings');
  return onSnapshot(settingsDocRef, docSnap => {
    if (docSnap.exists()) {
      onUpdate(docSnap.data() as UserSettings);
    }
  });
};

