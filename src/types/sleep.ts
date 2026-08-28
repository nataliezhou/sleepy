export type SleepQuality = 1 | 2 | 3 | 4 | 5;

export interface SleepSession {
  id: string;
  startTime: string; // ISO 8601 string (e.g. "2026-08-27T23:30:00.000Z")
  endTime: string;   // ISO 8601 string (e.g. "2026-08-28T07:45:00.000Z")
  durationMinutes: number;
  quality: SleepQuality;
  tags: string[];
  notes: string;
  syncedToSheets?: boolean;
  createdAt: string;
}

export interface ActiveSleepState {
  isSleeping: boolean;
  startTime: string | null;
}

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export interface UserSettings {
  targetHours: number;        // e.g. 8.0
  idealBedtime: string;       // e.g. "23:30"
  idealWakeTime: string;      // e.g. "07:30"
  sheetsWebhookUrl: string;   // Optional Google Apps Script webhook
  autoSyncToSheets: boolean;
  darkMode?: boolean;
  themeMode?: 'auto' | 'dark' | 'light';
  firebaseConfig?: FirebaseConfig;
}

export type AnalyticsTimeframe = '7d' | '30d' | '6m' | 'all';

export interface SleepScheduleStats {
  averageDurationMinutes: number;
  averageBedtimeMinutes: number;   // Minutes from midnight (0 - 1439)
  averageWakeTimeMinutes: number;  // Minutes from midnight (0 - 1439)
  formattedBedtime: string;        // e.g. "1:15 AM"
  formattedWakeTime: string;       // e.g. "8:50 AM"
  totalSessions: number;
  totalDurationHours: number;
  qualityAverage: number;
  goalMetPercentage: number;
  consistencyScore: number;        // 0 to 100%
  bedtimeVariabilityMinutes: number;
}
