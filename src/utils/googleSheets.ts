import type { SleepSession } from '../types/sleep';
import { formatDuration, formatIsoTime, getSleepSessionDate, formatSleepDate } from './sleepMath';

/**
 * Generates CSV content suitable for opening directly in Google Sheets or Excel
 */
export function generateSleepCsv(sessions: SleepSession[]): string {
  const headers = [
    'Date',
    'Day of Week',
    'Bedtime',
    'Wake Time',
    'Duration (Hours)',
    'Duration (Formatted)',
    'Sleep Quality (1-5)',
    'Tags',
    'Notes'
  ];

  const rows = sessions.map(session => {
    const sleepDate = getSleepSessionDate(session.startTime);
    const dateStr = sleepDate.toLocaleDateString();
    const dayOfWeek = sleepDate.toLocaleDateString([], { weekday: 'long' });
    const bedtime = formatIsoTime(session.startTime);
    const wakeTime = formatIsoTime(session.endTime);
    const hoursNum = (session.durationMinutes / 60).toFixed(2);
    const hoursFormatted = formatDuration(session.durationMinutes);
    const quality = session.quality.toString();
    const tags = `"${session.tags.join(', ')}"`;
    const notes = `"${(session.notes || '').replace(/"/g, '""')}"`;

    return [
      dateStr,
      dayOfWeek,
      bedtime,
      wakeTime,
      hoursNum,
      hoursFormatted,
      quality,
      tags,
      notes
    ].join(',');
  });

  // Include UTF-8 BOM for flawless Excel and Google Sheets character recognition
  return '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
}

/**
 * Trigger browser file download of CSV
 */
export function downloadCsvFile(sessions: SleepSession[], filename = 'somnia_sleep_history.csv') {
  const csvContent = generateSleepCsv(sessions);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Format sessions as Tab-Separated Values (TSV) for direct paste (Cmd+V) into Google Sheets
 */
export async function copyForGoogleSheets(sessions: SleepSession[]): Promise<boolean> {
  const headers = [
    'Date',
    'Day of Week',
    'Bedtime',
    'Wake Time',
    'Duration (Hours)',
    'Duration (Formatted)',
    'Quality (1-5)',
    'Tags',
    'Notes'
  ];

  const rows = sessions.map(session => {
    const sleepDate = getSleepSessionDate(session.startTime);
    const dateStr = sleepDate.toLocaleDateString();
    const dayOfWeek = sleepDate.toLocaleDateString([], { weekday: 'short' });
    const bedtime = formatIsoTime(session.startTime);
    const wakeTime = formatIsoTime(session.endTime);
    const hoursNum = (session.durationMinutes / 60).toFixed(2);
    const hoursFormatted = formatDuration(session.durationMinutes);
    const quality = session.quality.toString();
    const tags = session.tags.join(', ');
    const notes = (session.notes || '').replace(/[\t\r\n]+/g, ' ');

    return [
      dateStr,
      dayOfWeek,
      bedtime,
      wakeTime,
      hoursNum,
      hoursFormatted,
      quality,
      tags,
      notes
    ].join('\t');
  });

  const tsvText = [headers.join('\t'), ...rows].join('\n');

  try {
    await navigator.clipboard.writeText(tsvText);
    return true;
  } catch (err) {
    console.error('Failed to copy to clipboard', err);
    return false;
  }
}

/**
 * Send a sleep session to a Google Apps Script Webhook
 */
export async function syncSessionToGoogleSheetsWebhook(
  session: SleepSession,
  webhookUrl: string
): Promise<{ success: boolean; message: string }> {
  if (!webhookUrl || !webhookUrl.startsWith('http')) {
    return { success: false, message: 'Invalid Google Sheets Webhook URL.' };
  }

  const payload = {
    action: 'add_sleep_session',
    id: session.id,
    date: formatSleepDate(session.startTime),
    bedtime: formatIsoTime(session.startTime),
    wakeTime: formatIsoTime(session.endTime),
    durationHours: Number((session.durationMinutes / 60).toFixed(2)),
    durationFormatted: formatDuration(session.durationMinutes),
    quality: session.quality,
    tags: session.tags.join(', '),
    notes: session.notes,
    timestamp: new Date().toISOString()
  };

  try {
    // Google Apps Script requires mode: 'no-cors' or handling redirects
    await fetch(webhookUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    return { success: true, message: 'Synced to Google Sheet successfully!' };
  } catch (err: any) {
    return { success: false, message: err?.message || 'Network error syncing to Google Sheets' };
  }
}

/**
 * Sample Google Apps Script Code provided to user to paste into their Google Sheet
 */
export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * SOMNIA SLEEP TRACKER — GOOGLE APPS SCRIPT
 * 1. In your Google Sheet, go to Extensions > Apps Script
 * 2. Delete existing code and paste this code
 * 3. Click "Deploy" > "New deployment" > Select type: "Web app"
 * 4. Set "Execute as: Me" and "Who has access: Anyone"
 * 5. Copy the Web App URL and paste it into Somnia!
 */

function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    
    // Create headers if empty sheet
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "Date",
        "Bedtime",
        "Wake Time",
        "Duration (Hours)",
        "Duration Formatted",
        "Quality (1-5)",
        "Tags",
        "Notes",
        "Logged At"
      ]);
      // Format header row
      var headerRange = sheet.getRange(1, 1, 1, 9);
      headerRange.setFontWeight("bold");
      headerRange.setBackground("#1A2238");
      headerRange.setFontColor("#FFFFFF");
    }

    var data = JSON.parse(e.postData.contents);

    sheet.appendRow([
      data.date,
      data.bedtime,
      data.wakeTime,
      data.durationHours,
      data.durationFormatted,
      data.quality,
      data.tags,
      data.notes,
      new Date().toLocaleString()
    ]);

    return ContentService.createTextOutput(JSON.stringify({ status: "success" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
`;
