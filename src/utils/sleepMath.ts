import type { SleepSession, AnalyticsTimeframe, SleepScheduleStats } from '../types/sleep';

/**
 * Format total minutes to "7h 45m" or "< 1m"
 */
export function formatDuration(minutes: number): string {
  if (isNaN(minutes) || minutes <= 0) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

/**
 * Format minutes to decimal hours "7.8h"
 */
export function formatHoursDecimal(minutes: number): string {
  const hours = minutes / 60;
  return `${hours.toFixed(1)}h`;
}

/**
 * Format minutes from midnight (0 - 1439) into 12-hour format e.g. "1:15 AM"
 */
export function formatMinutesToTime(minutesFromMidnight: number): string {
  const normalized = ((Math.round(minutesFromMidnight) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const minsPadded = mins.toString().padStart(2, '0');
  
  return `${hours12}:${minsPadded} ${period}`;
}

/**
 * Format an ISO date string to time e.g. "11:30 PM"
 */
export function formatIsoTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '--:--';
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '--:--';
  }
}

/**
 * Format an ISO date string to short date e.g. "Thu, Oct 24"
 */
export function formatIsoDate(isoString: string): string {
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

/**
 * Format an ISO date string to "YYYY-MM-DD"
 */
export function getIsoDateKey(isoString: string): string {
  try {
    const d = new Date(isoString);
    const year = d.getFullYear();
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  } catch {
    return '';
  }
}

/**
 * Given a sleep start time, determines the date to which the sleep accumulates.
 * If tracking started at or after 8:00 PM (20:00), the sleep accumulates to the next day's date.
 * If tracking started before 8:00 PM (e.g. afternoon nap or early morning sleep),
 * it accumulates to the calendar date of the start time.
 */
export function getSleepSessionDate(startTimeIso: string): Date {
  const d = new Date(startTimeIso);
  if (isNaN(d.getTime())) return new Date();

  // If we start tracking after 8 pm (>= 20:00), sleep accumulates to the next day's
  if (d.getHours() >= 20) {
    d.setDate(d.getDate() + 1);
  }
  return d;
}

/**
 * Get "YYYY-MM-DD" accumulation date key for a sleep session
 */
export function getSleepSessionDateKey(startTimeIso: string): string {
  try {
    const d = getSleepSessionDate(startTimeIso);
    const year = d.getFullYear();
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  } catch {
    return '';
  }
}

/**
 * Format a sleep session's effective accumulation date to short date e.g. "Wed, Oct 24"
 */
export function formatSleepDate(startTimeIso: string): string {
  try {
    const d = getSleepSessionDate(startTimeIso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

/**
 * Calculate circular average time of day in minutes (0 - 1439)
 * Handles midnight rollover correctly (e.g. 11:30 PM and 1:30 AM -> 12:30 AM)
 */
export function calculateCircularAverageMinutes(minutesList: number[]): {
  averageMinutes: number;
  consistency: number; // 0 to 1
  variabilityMinutes: number;
} {
  if (minutesList.length === 0) {
    return { averageMinutes: 0, consistency: 0, variabilityMinutes: 0 };
  }

  let sumSin = 0;
  let sumCos = 0;

  for (const m of minutesList) {
    const angle = (m / 1440) * 2 * Math.PI;
    sumSin += Math.sin(angle);
    sumCos += Math.cos(angle);
  }

  const meanSin = sumSin / minutesList.length;
  const meanCos = sumCos / minutesList.length;
  
  // Vector length R in [0, 1]
  const R = Math.min(1, Math.sqrt(meanSin * meanSin + meanCos * meanCos));

  let meanAngle = Math.atan2(meanSin, meanCos);
  if (meanAngle < 0) {
    meanAngle += 2 * Math.PI;
  }

  const averageMinutes = Math.round((meanAngle / (2 * Math.PI)) * 1440) % 1440;
  
  // Angular deviation in minutes (for R near 1, sqrt(2*(1-R)) * 1440 / (2*pi))
  const angularDeviation = Math.sqrt(Math.max(0, 2 * (1 - R)));
  const variabilityMinutes = Math.round((angularDeviation / (2 * Math.PI)) * 1440);

  return {
    averageMinutes,
    consistency: R,
    variabilityMinutes
  };
}

/**
 * Get minutes from local midnight for a date
 */
export function getMinutesFromMidnight(d: Date): number {
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}

/**
 * Filter sessions by specified timeframe
 */
export function filterSessionsByTimeframe(
  sessions: SleepSession[],
  timeframe: AnalyticsTimeframe
): SleepSession[] {
  if (timeframe === 'all' || sessions.length === 0) {
    return [...sessions].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }

  const now = new Date().getTime();
  let cutoffDays = 7;

  if (timeframe === '7d') cutoffDays = 7;
  else if (timeframe === '30d') cutoffDays = 30;
  else if (timeframe === '6m') cutoffDays = 180;

  const cutoffTime = now - cutoffDays * 24 * 60 * 60 * 1000;

  return sessions
    .filter(s => new Date(s.endTime).getTime() >= cutoffTime)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
}

/**
 * Compute detailed schedule stats for a set of sessions
 */
export function computeSleepStats(
  sessions: SleepSession[],
  targetHours: number = 8
): SleepScheduleStats {
  if (sessions.length === 0) {
    return {
      averageDurationMinutes: 0,
      averageBedtimeMinutes: 0,
      averageWakeTimeMinutes: 0,
      formattedBedtime: '--:--',
      formattedWakeTime: '--:--',
      totalSessions: 0,
      totalDurationHours: 0,
      qualityAverage: 0,
      goalMetPercentage: 0,
      consistencyScore: 0,
      bedtimeVariabilityMinutes: 0
    };
  }

  const bedtimes: number[] = [];
  const wakeTimes: number[] = [];
  let totalMinutes = 0;
  let totalQuality = 0;
  let goalsMet = 0;

  for (const session of sessions) {
    totalMinutes += session.durationMinutes;
    totalQuality += session.quality;
    if (session.durationMinutes >= targetHours * 60) {
      goalsMet++;
    }

    const start = new Date(session.startTime);
    const end = new Date(session.endTime);
    
    bedtimes.push(getMinutesFromMidnight(start));
    wakeTimes.push(getMinutesFromMidnight(end));
  }

  const avgDuration = Math.round(totalMinutes / sessions.length);
  const bedtimeStats = calculateCircularAverageMinutes(bedtimes);
  const wakeStats = calculateCircularAverageMinutes(wakeTimes);

  return {
    averageDurationMinutes: avgDuration,
    averageBedtimeMinutes: bedtimeStats.averageMinutes,
    averageWakeTimeMinutes: wakeStats.averageMinutes,
    formattedBedtime: formatMinutesToTime(bedtimeStats.averageMinutes),
    formattedWakeTime: formatMinutesToTime(wakeStats.averageMinutes),
    totalSessions: sessions.length,
    totalDurationHours: Number((totalMinutes / 60).toFixed(1)),
    qualityAverage: Number((totalQuality / sessions.length).toFixed(1)),
    goalMetPercentage: Math.round((goalsMet / sessions.length) * 100),
    consistencyScore: Math.round(bedtimeStats.consistency * 100),
    bedtimeVariabilityMinutes: bedtimeStats.variabilityMinutes
  };
}

/**
 * Generate 30+ days of realistic sleep history for demoing
 */
export function generateDemoSleepData(): SleepSession[] {
  const sessions: SleepSession[] = [];
  const now = new Date();
  const sampleTags = [
    ['Deep Sleep', 'Reading'],
    ['Caffeine late', 'Screen time'],
    ['Workout', 'Meditation'],
    ['Deep Sleep', 'No screen'],
    ['Woke up at 4am', 'Stress'],
    ['Deep Sleep', 'Melatonin'],
    ['Restless', 'Warm room'],
    ['Weekend sleep-in', 'Rested']
  ];

  for (let i = 32; i >= 1; i--) {
    const sessionDate = new Date(now);
    sessionDate.setDate(now.getDate() - i);

    // Bedtime around 11:15 PM - 1:45 AM
    const isLateNight = Math.random() > 0.4;
    const bedHour = isLateNight ? (Math.random() > 0.5 ? 0 : 1) : 23;
    const bedMinute = Math.floor(Math.random() * 50);

    const startTime = new Date(sessionDate);
    if (bedHour === 23) {
      startTime.setHours(23, bedMinute, 0, 0);
    } else {
      // Past midnight
      startTime.setDate(startTime.getDate() + 1);
      startTime.setHours(bedHour, bedMinute, 0, 0);
    }

    // Sleep duration between 6.2 and 8.8 hours
    const durationHours = 6.2 + Math.random() * 2.6;
    const durationMinutes = Math.round(durationHours * 60);

    const endTime = new Date(startTime.getTime() + durationMinutes * 60 * 1000);

    // Quality rating correlated slightly with duration
    let quality: 1 | 2 | 3 | 4 | 5 = 4;
    if (durationHours > 7.8) quality = Math.random() > 0.3 ? 5 : 4;
    else if (durationHours > 7.0) quality = Math.random() > 0.4 ? 4 : 3;
    else if (durationHours > 6.3) quality = Math.random() > 0.5 ? 3 : 2;
    else quality = 2;

    const tags = sampleTags[i % sampleTags.length];
    const notesList = [
      'Slept very deeply, woke up refreshed.',
      'Felt a little tired after lunch coffee.',
      'Calm night, read before sleeping.',
      'Workout really helped me fall asleep fast.',
      'Woke up once to drink water.',
      'Consistent schedule pays off.'
    ];

    sessions.push({
      id: `demo-session-${i}-${Date.now()}`,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      durationMinutes,
      quality,
      tags,
      notes: notesList[i % notesList.length],
      syncedToSheets: true,
      createdAt: endTime.toISOString()
    });
  }

  return sessions;
}

/**
 * Check if current time falls in automatic night mode:
 * 8:00 PM (20:00) to 6:59:59 AM (< 7:00) -> Night Mode
 * 7:00 AM (07:00) to 7:59:59 PM (< 20:00) -> Day Mode
 */
export function isNightTimeNow(): boolean {
  const now = new Date();
  const hours = now.getHours();
  return hours >= 20 || hours < 7;
}
