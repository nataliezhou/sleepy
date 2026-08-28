import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import type { SleepSession, ActiveSleepState, UserSettings, SleepQuality, FirebaseConfig } from '../types/sleep';
import { generateDemoSleepData, isNightTimeNow } from '../utils/sleepMath';
import { syncSessionToGoogleSheetsWebhook } from '../utils/googleSheets';
import {
  initFirebase,
  getStoredFirebaseConfig,
  saveStoredFirebaseConfig,
  subscribeAuth,
  signInAsGuest as fbSignInAsGuest,
  signInWithEmail as fbSignInWithEmail,
  signUpWithEmail as fbSignUpWithEmail,
  signInWithGoogle as fbSignInWithGoogle,
  logoutUser as fbLogoutUser,
  subscribeFirestoreSessions,
  saveFirestoreSession,
  deleteFirestoreSession,
  syncAllLocalToFirestore,
  saveFirestoreActiveSleep,
  subscribeFirestoreActiveSleep,
  saveFirestoreSettings,
  subscribeFirestoreSettings
} from '../services/firebase';
import type { User } from 'firebase/auth';

interface SleepContextType {
  sessions: SleepSession[];
  activeSleep: ActiveSleepState;
  settings: UserSettings;
  user: User | null;
  isFirebaseConfigured: boolean;
  isCloudSyncing: boolean;
  cloudError: string | null;
  startSleep: () => void;
  resumeSession: (session: SleepSession) => void;
  wakeUp: (quality: SleepQuality, tags: string[], notes: string) => Promise<SleepSession>;
  cancelActiveSleep: () => void;
  addManualSession: (data: {
    startTime: string;
    endTime: string;
    quality: SleepQuality;
    tags: string[];
    notes: string;
  }) => Promise<SleepSession>;
  updateSession: (session: SleepSession) => void;
  deleteSession: (id: string) => void;
  loadDemoData: () => void;
  clearAllData: () => void;
  updateSettings: (newSettings: Partial<UserSettings>) => void;
  syncSession: (sessionId: string) => Promise<{ success: boolean; message: string }>;
  isSyncing: boolean;
  // Firebase Auth & Cloud Actions
  signInAsGuest: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (email: string, pass: string) => Promise<void>;
  signInWithGoogle: () => Promise<any>;
  logout: () => Promise<void>;
  saveFirebaseConfig: (config: FirebaseConfig | null) => void;
  uploadLocalDataToCloud: () => Promise<number>;
}

const STORAGE_KEYS = {
  SESSIONS: 'eepy_sleep_sessions_v2',
  ACTIVE_SLEEP: 'eepy_active_sleep_v2',
  SETTINGS: 'eepy_user_settings_v2'
};

const DEFAULT_SETTINGS: UserSettings = {
  targetHours: 8.0,
  idealBedtime: '23:30',
  idealWakeTime: '07:30',
  sheetsWebhookUrl: '',
  autoSyncToSheets: true,
  themeMode: 'auto',
  darkMode: isNightTimeNow()
};

const SleepContext = createContext<SleepContextType | undefined>(undefined);

export const SleepProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isFirebaseConfigured, setIsFirebaseConfigured] = useState<boolean>(() => {
    return Boolean(getStoredFirebaseConfig());
  });
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  // Local storage state fallback (no demo data loaded automatically)
  const [sessions, setSessions] = useState<SleepSession[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SESSIONS);
      if (stored) {
        const parsed = JSON.parse(stored) as SleepSession[];
        const filtered = parsed.filter(s => !s.id.startsWith('demo-'));
        try {
          localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(filtered));
        } catch {
          // ignore
        }
        return filtered;
      }
      return [];
    } catch {
      return [];
    }
  });

  const [activeSleep, setActiveSleep] = useState<ActiveSleepState>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ACTIVE_SLEEP);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return { isSleeping: false, startTime: null };
  });

  const [settings, setSettings] = useState<UserSettings>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (stored) return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  const [isSyncing, setIsSyncing] = useState(false);
  const isUpdatingFromCloudRef = useRef(false);

  // Initialize Firebase and subscribe to auth state
  useEffect(() => {
    const config = getStoredFirebaseConfig();
    if (config) {
      setIsFirebaseConfigured(true);
      const initialized = initFirebase(config);
      if (initialized) {
        const unsubscribeAuth = subscribeAuth(currentUser => {
          setUser(currentUser);
        });
        return () => {
          unsubscribeAuth();
        };
      }
    } else {
      setIsFirebaseConfigured(false);
      setUser(null);
    }
  }, []);

  // When user changes (logs in or logs out):
  useEffect(() => {
    if (user) {
      // User is logged in: all demo data MUST NOT apply anymore!
      // Immediately clear demo sessions from memory
      setSessions(prev => prev.filter(s => !s.id.startsWith('demo-')));

      setIsCloudSyncing(true);
      setCloudError(null);

      // Check user-specific local cache first for instant load
      const userCacheKey = `${STORAGE_KEYS.SESSIONS}_${user.uid}`;
      try {
        const cached = localStorage.getItem(userCacheKey);
        if (cached) {
          const parsed = JSON.parse(cached) as SleepSession[];
          setSessions(parsed.filter(s => !s.id.startsWith('demo-')));
        } else {
          setSessions([]);
        }
      } catch {
        setSessions([]);
      }

      // Subscribe to real-time sleep sessions in Firestore
      const unsubscribeSessions = subscribeFirestoreSessions(
        user.uid,
        cloudSessions => {
          isUpdatingFromCloudRef.current = true;
          // Exclude any demo data from real cloud sessions
          const cleanSessions = cloudSessions.filter(s => !s.id.startsWith('demo-'));
          setSessions(cleanSessions);
          setIsCloudSyncing(false);
          try {
            localStorage.setItem(userCacheKey, JSON.stringify(cleanSessions));
          } catch {
            // ignore
          }
        },
        err => {
          setCloudError(err.message);
          setIsCloudSyncing(false);
        }
      );

      // Subscribe to active sleep state in Firestore
      const unsubscribeActive = subscribeFirestoreActiveSleep(user.uid, cloudActiveState => {
        setActiveSleep(cloudActiveState);
      });

      // Subscribe to user settings in Firestore (dark mode, targets, preferences)
      const unsubscribeSettings = subscribeFirestoreSettings(user.uid, cloudSettings => {
        if (cloudSettings) {
          setSettings(prev => ({ ...prev, ...cloudSettings }));
        }
      });

      return () => {
        unsubscribeSessions();
        unsubscribeActive();
        unsubscribeSettings();
      };
    } else {
      // User is NOT logged in: load only real offline sessions (no demo data)
      const stored = localStorage.getItem(STORAGE_KEYS.SESSIONS);
      if (stored) {
        try {
          const parsed = JSON.parse(stored) as SleepSession[];
          setSessions(parsed.filter(s => !s.id.startsWith('demo-')));
        } catch {
          setSessions([]);
        }
      } else {
        setSessions([]);
      }
    }
  }, [user]);

  // Keep localStorage updated as offline cache
  useEffect(() => {
    try {
      if (user) {
        // Save user sessions to user-specific cache (excluding demo data)
        const cleanSessions = sessions.filter(s => !s.id.startsWith('demo-'));
        localStorage.setItem(`${STORAGE_KEYS.SESSIONS}_${user.uid}`, JSON.stringify(cleanSessions));
      } else {
        // Save guest / demo sessions
        localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
      }
    } catch (e) {
      console.error('Failed to save sessions to localStorage', e);
    }
  }, [sessions, user]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_SLEEP, JSON.stringify(activeSleep));
    } catch (e) {
      console.error('Failed to save active sleep to localStorage', e);
    }
  }, [activeSleep]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.error('Failed to save settings', e);
    }
  }, [settings]);

  // Automatic Time-Based Theme Schedule:
  // At 7:00 AM: switches to Day Mode (light theme)
  // At 8:00 PM: switches to Night Mode (dark theme)
  useEffect(() => {
    const applyScheduledTheme = () => {
      const mode = settings.themeMode || 'auto';
      let isDark = false;

      if (mode === 'auto') {
        isDark = isNightTimeNow();
      } else {
        isDark = mode === 'dark' || (mode !== 'light' && Boolean(settings.darkMode));
      }

      if (isDark) {
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
    };

    applyScheduledTheme();

    // Check periodically so transitions at 7:00 AM and 8:00 PM happen live
    const interval = setInterval(applyScheduledTheme, 10000);

    // Re-check when app regains focus or visibility
    const handleFocus = () => applyScheduledTheme();
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [settings.themeMode, settings.darkMode]);

  const startSleep = () => {
    const startTime = new Date().toISOString();
    const newState = {
      isSleeping: true,
      startTime
    };
    setActiveSleep(newState);

    if (user) {
      saveFirestoreActiveSleep(user.uid, newState).catch(console.error);
    }
  };

  const resumeSession = (session: SleepSession) => {
    const newState = {
      isSleeping: true,
      startTime: session.startTime
    };
    setActiveSleep(newState);
    // Remove the completed entry from logged sessions so it continues live
    setSessions(prev => prev.filter(s => s.id !== session.id));

    if (user) {
      saveFirestoreActiveSleep(user.uid, newState).catch(console.error);
      deleteFirestoreSession(user.uid, session.id).catch(console.error);
    }
  };

  const cancelActiveSleep = () => {
    const newState = {
      isSleeping: false,
      startTime: null
    };
    setActiveSleep(newState);

    if (user) {
      saveFirestoreActiveSleep(user.uid, newState).catch(console.error);
    }
  };

  const wakeUp = async (
    quality: SleepQuality,
    tags: string[],
    notes: string
  ): Promise<SleepSession> => {
    const endTime = new Date().toISOString();
    const startTime = activeSleep.startTime || new Date(Date.now() - 8 * 3600 * 1000).toISOString();
    const durationMs = new Date(endTime).getTime() - new Date(startTime).getTime();
    const durationMinutes = Math.max(1, Math.round(durationMs / (60 * 1000)));

    const newSession: SleepSession = {
      id: `sleep-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      startTime,
      endTime,
      durationMinutes,
      quality,
      tags,
      notes,
      syncedToSheets: false,
      createdAt: new Date().toISOString()
    };

    const emptyActive = { isSleeping: false, startTime: null };
    // Optimistic UI updates with 0ms delay
    setActiveSleep(emptyActive);
    setSessions(prev => [newSession, ...prev]);

    // Background cloud sync (parallel & non-blocking)
    if (user) {
      saveFirestoreSession(user.uid, newSession).catch(err => console.error('Firestore save failed', err));
      saveFirestoreActiveSleep(user.uid, emptyActive).catch(err => console.error('Firestore active sleep failed', err));
    }

    // Auto sync to Google Sheets if configured
    if (settings.autoSyncToSheets && settings.sheetsWebhookUrl) {
      setIsSyncing(true);
      syncSessionToGoogleSheetsWebhook(newSession, settings.sheetsWebhookUrl)
        .then(res => {
          if (res.success) {
            newSession.syncedToSheets = true;
            setSessions(prev => prev.map(s => (s.id === newSession.id ? { ...s, syncedToSheets: true } : s)));
            if (user) {
              saveFirestoreSession(user.uid, newSession).catch(console.error);
            }
          }
        })
        .catch(err => console.error('Sheets sync failed', err))
        .finally(() => setIsSyncing(false));
    }

    return newSession;
  };

  const addManualSession = async (data: {
    startTime: string;
    endTime: string;
    quality: SleepQuality;
    tags: string[];
    notes: string;
  }): Promise<SleepSession> => {
    const startMs = new Date(data.startTime).getTime();
    const endMs = new Date(data.endTime).getTime();
    const durationMs = Math.max(0, endMs - startMs);
    const durationMinutes = Math.max(1, Math.round(durationMs / (60 * 1000)));

    const newSession: SleepSession = {
      id: `sleep-manual-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      startTime: data.startTime,
      endTime: data.endTime,
      durationMinutes,
      quality: data.quality,
      tags: data.tags,
      notes: data.notes,
      syncedToSheets: false,
      createdAt: new Date().toISOString()
    };

    // Optimistic UI update immediately
    setSessions(prev => [newSession, ...prev]);

    // Save to Firestore in background
    if (user) {
      saveFirestoreSession(user.uid, newSession).catch(err => console.error('Firestore manual save failed', err));
    }

    if (settings.autoSyncToSheets && settings.sheetsWebhookUrl) {
      setIsSyncing(true);
      syncSessionToGoogleSheetsWebhook(newSession, settings.sheetsWebhookUrl)
        .then(res => {
          if (res.success) {
            newSession.syncedToSheets = true;
            setSessions(prev => prev.map(s => (s.id === newSession.id ? { ...s, syncedToSheets: true } : s)));
            if (user) {
              saveFirestoreSession(user.uid, newSession).catch(console.error);
            }
          }
        })
        .catch(err => console.error('Sheets sync failed', err))
        .finally(() => setIsSyncing(false));
    }

    return newSession;
  };

  const updateSession = (updatedSession: SleepSession) => {
    setSessions(prev =>
      prev.map(s => (s.id === updatedSession.id ? updatedSession : s))
    );
    if (user) {
      saveFirestoreSession(user.uid, updatedSession).catch(console.error);
    }
  };

  const deleteSession = (id: string) => {
    setSessions(prev => prev.filter(s => s.id !== id));
    if (user) {
      deleteFirestoreSession(user.uid, id).catch(console.error);
    }
  };

  const loadDemoData = () => {
    const demo = generateDemoSleepData();
    setSessions(demo);
    if (user) {
      syncAllLocalToFirestore(user.uid, demo).catch(console.error);
    }
  };

  const clearAllData = () => {
    setSessions([]);
    setActiveSleep({ isSleeping: false, startTime: null });
  };

  const updateSettings = (newSettings: Partial<UserSettings>) => {
    setSettings(prev => {
      const updated = { ...prev, ...newSettings };
      if (user) {
        saveFirestoreSettings(user.uid, updated).catch(console.error);
      }
      return updated;
    });
  };

  const syncSession = async (sessionId: string): Promise<{ success: boolean; message: string }> => {
    const session = sessions.find(s => s.id === sessionId);
    if (!session) return { success: false, message: 'session not found' };
    if (!settings.sheetsWebhookUrl) return { success: false, message: 'no google sheets webhook configured' };

    setIsSyncing(true);
    try {
      const result = await syncSessionToGoogleSheetsWebhook(session, settings.sheetsWebhookUrl);
      if (result.success) {
        const updated = { ...session, syncedToSheets: true };
        setSessions(prev => prev.map(s => (s.id === sessionId ? updated : s)));
        if (user) {
          await saveFirestoreSession(user.uid, updated);
        }
      }
      return result;
    } finally {
      setIsSyncing(false);
    }
  };

  // Firebase auth & config actions
  const signInAsGuest = async () => {
    setCloudError(null);
    try {
      await fbSignInAsGuest();
    } catch (e: unknown) {
      const err = e as Error;
      setCloudError(err.message);
      throw err;
    }
  };

  const signInWithEmail = async (email: string, pass: string) => {
    setCloudError(null);
    try {
      await fbSignInWithEmail(email, pass);
    } catch (e: unknown) {
      const err = e as Error;
      setCloudError(err.message);
      throw err;
    }
  };

  const signUpWithEmail = async (email: string, pass: string) => {
    setCloudError(null);
    try {
      await fbSignUpWithEmail(email, pass);
    } catch (e: unknown) {
      const err = e as Error;
      setCloudError(err.message);
      throw err;
    }
  };

  const signInWithGoogle = () => {
    setCloudError(null);
    return fbSignInWithGoogle().catch((e: unknown) => {
      const err = e as Error;
      setCloudError(err.message);
      throw err;
    });
  };

  const logout = async () => {
    await fbLogoutUser();
    setUser(null);
  };

  const saveFirebaseConfig = (config: FirebaseConfig | null) => {
    saveStoredFirebaseConfig(config);
    if (config) {
      setIsFirebaseConfigured(true);
      const initialized = initFirebase(config);
      if (initialized) {
        subscribeAuth(u => setUser(u));
      }
    } else {
      setIsFirebaseConfigured(false);
      logout();
    }
  };

  const uploadLocalDataToCloud = async (): Promise<number> => {
    if (!user) throw new Error('Sign in first to sync to the cloud');
    const realSessions = sessions.filter(s => !s.id.startsWith('demo-'));
    if (realSessions.length === 0) return 0;
    const count = await syncAllLocalToFirestore(user.uid, realSessions);
    return count;
  };

  return (
    <SleepContext.Provider
      value={{
        sessions,
        activeSleep,
        settings,
        user,
        isFirebaseConfigured,
        isCloudSyncing,
        cloudError,
        startSleep,
        resumeSession,
        wakeUp,
        cancelActiveSleep,
        addManualSession,
        updateSession,
        deleteSession,
        loadDemoData,
        clearAllData,
        updateSettings,
        syncSession,
        isSyncing,
        signInAsGuest,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        logout,
        saveFirebaseConfig,
        uploadLocalDataToCloud
      }}
    >
      {children}
    </SleepContext.Provider>
  );
};

export const useSleep = () => {
  const context = useContext(SleepContext);
  if (!context) {
    throw new Error('useSleep must be used within a SleepProvider');
  }
  return context;
};
