import React, { useState } from 'react';
import { Sheet, Download, Copy, Check, ExternalLink, HelpCircle, RefreshCw, Sparkles, Send } from 'lucide-react';
import { useSleep } from '../context/SleepContext';
import { downloadCsvFile, copyForGoogleSheets, GOOGLE_APPS_SCRIPT_CODE, syncSessionToGoogleSheetsWebhook } from '../utils/googleSheets';
import { formatDuration, formatIsoDate, formatIsoTime } from '../utils/sleepMath';

export const GoogleSheetsView: React.FC = () => {
  const { sessions, settings, updateSettings, isSyncing } = useSleep();
  const [copiedCsv, setCopiedCsv] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [syncAllMsg, setSyncAllMsg] = useState<string | null>(null);

  const handleDownloadCsv = () => {
    downloadCsvFile(sessions, `somnia_sleep_history_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const handleCopyClipboard = async () => {
    const success = await copyForGoogleSheets(sessions);
    if (success) {
      setCopiedCsv(true);
      setTimeout(() => setCopiedCsv(false), 2500);
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleTestWebhook = async () => {
    if (!settings.sheetsWebhookUrl) {
      setTestResult({ success: false, message: 'Please enter a Webhook URL first.' });
      return;
    }

    setIsTesting(true);
    setTestResult(null);

    const dummySession = sessions[0] || {
      id: 'test-ping',
      startTime: new Date().toISOString(),
      endTime: new Date().toISOString(),
      durationMinutes: 480,
      quality: 5,
      tags: ['Test Ping'],
      notes: 'Connection test from Somnia',
      createdAt: new Date().toISOString()
    };

    const res = await syncSessionToGoogleSheetsWebhook(dummySession, settings.sheetsWebhookUrl);
    setTestResult(res);
    setIsTesting(false);
  };

  const handleSyncAll = async () => {
    if (!settings.sheetsWebhookUrl) {
      setSyncAllMsg('Please configure your Google Sheets Webhook URL below.');
      return;
    }

    setSyncAllMsg('Syncing all sessions to Google Sheet...');
    let successCount = 0;

    for (const session of sessions.slice(0, 10)) {
      const res = await syncSessionToGoogleSheetsWebhook(session, settings.sheetsWebhookUrl);
      if (res.success) successCount++;
    }

    setSyncAllMsg(`Synced ${successCount} sessions to Google Sheets!`);
    setTimeout(() => setSyncAllMsg(null), 4000);
  };

  return (
    <div className="sheets-view">
      <div className="view-header">
        <div>
          <h2 className="view-title">google sheets</h2>
          <span className="view-subtitle">export or sync sleep data to the cloud</span>
        </div>
      </div>

      {/* 1-Tap Export Actions Card */}
      <div className="export-action-card">
        <div className="card-heading-group">
          <div className="sheets-logo-box">
            <Sheet size={22} className="sheets-icon" />
          </div>
          <div>
            <h3 className="card-title">instant export</h3>
            <p className="card-sub">export your {sessions.length} sleep records directly into google sheets</p>
          </div>
        </div>

        <div className="export-buttons-grid">
          <button className="btn-primary export-btn" onClick={handleDownloadCsv}>
            <Download size={16} />
            <span>download csv for sheets</span>
          </button>

          <button className="btn-secondary export-btn" onClick={handleCopyClipboard}>
            {copiedCsv ? <Check size={16} color="#10B981" /> : <Copy size={16} />}
            <span>{copiedCsv ? 'copied to clipboard!' : 'copy formatted table'}</span>
          </button>
        </div>

        <p className="copy-tip">
          tip: tap <strong>copy formatted table</strong>, then open any google sheet and press <strong>cmd+v / ctrl+v</strong> to paste instantly!
        </p>
      </div>

      {/* Cloud Auto-Sync with Google Apps Script */}
      <div className="sync-settings-card">
        <div className="sync-card-header">
          <div>
            <div className="sync-status-badge">
              <span className={`status-dot ${settings.sheetsWebhookUrl ? 'active' : ''}`}></span>
              <span>{settings.sheetsWebhookUrl ? 'auto-sync ready' : 'setup free cloud sync'}</span>
            </div>
            <h3 className="card-title" style={{ marginTop: '0.35rem' }}>google sheets live webhook</h3>
          </div>
        </div>

        <p className="sync-card-desc">
          connect your google sheet so every time you tap "wake up", your sleep session is automatically added as a new row in your private google sheet in the cloud.
        </p>

        <div className="webhook-input-group">
          <label className="webhook-label">google apps script webhook url</label>
          <div className="input-with-button">
            <input
              type="url"
              className="webhook-url-input"
              placeholder="https://script.google.com/macros/s/.../exec"
              value={settings.sheetsWebhookUrl}
              onChange={e => updateSettings({ sheetsWebhookUrl: e.target.value.trim() })}
            />
            <button
              className="btn-secondary test-btn"
              onClick={handleTestWebhook}
              disabled={isTesting || !settings.sheetsWebhookUrl}
            >
              {isTesting ? <RefreshCw size={14} className="spin" /> : <Send size={14} />}
              <span>test</span>
            </button>
          </div>
        </div>

        {testResult && (
          <div className={`test-feedback-banner ${testResult.success ? 'success' : 'error'}`}>
            {testResult.success ? <Check size={14} /> : <HelpCircle size={14} />}
            <span>{testResult.message}</span>
          </div>
        )}

        {settings.sheetsWebhookUrl && (
          <button
            className="btn-secondary sync-all-btn"
            onClick={handleSyncAll}
            disabled={isSyncing}
          >
            <RefreshCw size={14} className={isSyncing ? 'spin' : ''} />
            <span>sync recent records now</span>
          </button>
        )}

        {syncAllMsg && (
          <div className="sync-feedback">
            <span>{syncAllMsg}</span>
          </div>
        )}

        {/* 2-Minute Setup Accordion / Guide */}
        <div className="setup-guide-box">
          <div className="guide-header">
            <Sparkles size={16} className="guide-sparkle" />
            <h4 className="guide-heading">free 2-minute google sheet setup</h4>
          </div>

          <ol className="step-list">
            <li>
              open a new google sheet at{' '}
              <a href="https://sheets.new" target="_blank" rel="noreferrer" className="link-ext">
                sheets.new <ExternalLink size={11} />
              </a>
            </li>
            <li>in the top menu, select <strong>extensions &gt; apps script</strong></li>
            <li>delete any code in the editor and click <strong>copy google apps script</strong> below</li>
            <li>paste it and click <strong>deploy &gt; new deployment</strong></li>
            <li>select type: <strong>web app</strong></li>
            <li>set <em>execute as: me</em> and <em>who has access: anyone</em></li>
            <li>click <strong>deploy</strong>, copy the web app url, and paste it into the box above!</li>
          </ol>

          <button className="btn-secondary copy-script-btn" onClick={handleCopyScript}>
            {copiedScript ? <Check size={14} color="#10B981" /> : <Copy size={14} />}
            <span>{copiedScript ? 'copied apps script code!' : 'copy google apps script code'}</span>
          </button>
        </div>
      </div>

      {/* Table Preview */}
      <div className="preview-card">
        <h4 className="preview-heading">recent data preview</h4>
        <div className="table-responsive">
          <table className="preview-table">
            <thead>
              <tr>
                <th>date</th>
                <th>bedtime</th>
                <th>wake time</th>
                <th>duration</th>
                <th>quality</th>
              </tr>
            </thead>
            <tbody>
              {sessions.slice(0, 5).map(s => (
                <tr key={s.id}>
                  <td>{formatIsoDate(s.startTime).toLowerCase()}</td>
                  <td>{formatIsoTime(s.startTime).toLowerCase()}</td>
                  <td>{formatIsoTime(s.endTime).toLowerCase()}</td>
                  <td className="mono">{formatDuration(s.durationMinutes)}</td>
                  <td>{s.quality}/5</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        .sheets-view {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
          padding: 1.25rem;
        }

        .view-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .view-title {
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--text-primary);
          letter-spacing: -0.02em;
        }

        .view-subtitle {
          font-size: 0.82rem;
          color: var(--text-secondary);
          font-weight: 600;
        }

        .export-action-card {
          background: #FFFFFF;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-soft);
          padding: 1.15rem;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .card-heading-group {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .sheets-logo-box {
          width: 44px;
          height: 44px;
          border-radius: var(--radius-md);
          background: var(--card-mint);
          border: 1.5px solid var(--card-mint-border);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .sheets-icon {
          color: var(--accent-primary);
        }

        .card-title {
          font-size: 1.1rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .card-sub {
          font-size: 0.78rem;
          color: var(--text-secondary);
        }

        .export-buttons-grid {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .export-btn {
          width: 100%;
          padding: 0.75rem;
          font-size: 0.88rem;
          justify-content: center;
        }

        .copy-tip {
          font-size: 0.76rem;
          color: var(--text-muted);
          line-height: 1.4;
          background: #F4FAF8;
          padding: 0.5rem 0.75rem;
          border-radius: var(--radius-sm);
        }

        .copy-tip strong {
          color: var(--accent-primary);
        }

        /* Sync Card */
        .sync-settings-card {
          background: #FFFFFF;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-soft);
          padding: 1.15rem;
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
        }

        .sync-status-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.25rem 0.65rem;
          border-radius: var(--radius-full);
          background: var(--card-mint);
          border: 1.5px solid var(--card-mint-border);
          font-size: 0.72rem;
          font-weight: 700;
          color: var(--text-secondary);
        }

        .status-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #94A3B8;
        }

        .status-dot.active {
          background: #10B981;
          box-shadow: 0 0 6px #10B981;
        }

        .sync-card-desc {
          font-size: 0.82rem;
          color: var(--text-secondary);
          line-height: 1.45;
        }

        .webhook-input-group {
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
        }

        .webhook-label {
          font-size: 0.76rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .input-with-button {
          display: flex;
          gap: 0.4rem;
        }

        .webhook-url-input {
          flex: 1;
          background: #F8FCFB;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-md);
          color: var(--text-primary);
          padding: 0.65rem;
          font-size: 0.82rem;
          outline: none;
        }

        .webhook-url-input:focus {
          border-color: var(--accent-primary);
        }

        .test-btn {
          padding: 0.65rem 0.95rem;
          font-size: 0.82rem;
        }

        .test-feedback-banner {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.55rem 0.75rem;
          border-radius: var(--radius-sm);
          font-size: 0.78rem;
          font-weight: 600;
        }

        .test-feedback-banner.success {
          background: #D1FAE5;
          border: 1px solid #A7F3D0;
          color: #065F46;
        }

        .test-feedback-banner.error {
          background: #FEE2E2;
          border: 1px solid #FECACA;
          color: #991B1B;
        }

        .sync-all-btn {
          width: 100%;
          justify-content: center;
          padding: 0.65rem;
          font-size: 0.82rem;
        }

        .sync-feedback {
          font-size: 0.78rem;
          color: #059669;
          font-weight: 700;
          text-align: center;
        }

        /* Setup Guide */
        .setup-guide-box {
          background: #F8FCFB;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-md);
          padding: 0.85rem;
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
        }

        .guide-header {
          display: flex;
          align-items: center;
          gap: 0.4rem;
        }

        .guide-sparkle {
          color: var(--accent-sun);
        }

        .guide-heading {
          font-size: 0.85rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .step-list {
          padding-left: 1.25rem;
          font-size: 0.78rem;
          color: var(--text-secondary);
          line-height: 1.6;
        }

        .step-list li {
          margin-bottom: 0.25rem;
        }

        .link-ext {
          color: var(--accent-primary);
          display: inline-flex;
          align-items: center;
          gap: 2px;
          font-weight: 700;
        }

        .copy-script-btn {
          width: 100%;
          justify-content: center;
          padding: 0.6rem;
          font-size: 0.8rem;
        }

        /* Table Preview */
        .preview-card {
          background: #FFFFFF;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-soft);
          padding: 1.15rem;
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
        }

        .preview-heading {
          font-size: 0.88rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .table-responsive {
          overflow-x: auto;
        }

        .preview-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.78rem;
          text-align: left;
        }

        .preview-table th {
          color: var(--text-muted);
          font-weight: 700;
          padding: 0.45rem 0.5rem;
          border-bottom: 1.5px solid var(--border-subtle);
        }

        .preview-table td {
          color: var(--text-secondary);
          padding: 0.5rem;
          border-bottom: 1px solid var(--border-subtle);
        }

        .spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};
