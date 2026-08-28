import React, { useState } from 'react';
import { X, Target, Sheet, Globe, HelpCircle, Check, Copy, Cloud, LogOut, Key, UserCheck, UploadCloud, Download, ExternalLink, Database } from 'lucide-react';
import { useSleep } from '../context/SleepContext';
import { downloadCsvFile, copyForGoogleSheets } from '../utils/googleSheets';
import type { FirebaseConfig } from '../types/sleep';

const GoogleIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const {
    settings,
    updateSettings,
    loadDemoData,
    clearAllData,
    sessions,
    user,
    isFirebaseConfigured,
    signInAsGuest,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    logout,
    saveFirebaseConfig,
    uploadLocalDataToCloud
  } = useSleep();

  const [targetHours, setTargetHours] = useState(settings.targetHours);
  const [copiedRules, setCopiedRules] = useState(false);
  const [copiedTable, setCopiedTable] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'cloud' | 'export' | 'hosting'>('general');
  const [saveToast, setSaveToast] = useState(false);

  // Firebase auth & config local inputs
  const [emailInput, setEmailInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [isSignUpMode, setIsSignUpMode] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Firebase config input
  const [configPasteInput, setConfigPasteInput] = useState('');
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const FIRESTORE_RULES_CODE = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}`;

  const handleSave = () => {
    updateSettings({
      targetHours
    });
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);
  };

  const handleDownloadCsv = () => {
    downloadCsvFile(sessions, `sleep_tracker_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const handleCopyTable = async () => {
    const ok = await copyForGoogleSheets(sessions);
    if (ok) {
      setCopiedTable(true);
      setTimeout(() => setCopiedTable(false), 3000);
    }
  };

  const handleCopyRules = async () => {
    try {
      await navigator.clipboard.writeText(FIRESTORE_RULES_CODE);
      setCopiedRules(true);
      setTimeout(() => setCopiedRules(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleParseAndSaveConfig = () => {
    try {
      const text = configPasteInput.trim();
      let apiKey = '';
      let projectId = '';
      let appId = '';
      let authDomain = '';
      let storageBucket = '';
      let messagingSenderId = '';

      // Try strict JSON first if valid
      try {
        const parsedJson = JSON.parse(text);
        apiKey = parsedJson.apiKey || '';
        projectId = parsedJson.projectId || '';
        appId = parsedJson.appId || '';
        authDomain = parsedJson.authDomain || '';
        storageBucket = parsedJson.storageBucket || '';
        messagingSenderId = parsedJson.messagingSenderId || '';
      } catch {
        // Fallback: robust regex matching for standard JavaScript object literals with unquoted keys
        const extract = (key: string) => {
          const match = text.match(new RegExp(`['"]?${key}['"]?\\s*:\\s*['"]([^'"]+)['"]`));
          return match ? match[1] : '';
        };
        apiKey = extract('apiKey');
        projectId = extract('projectId');
        appId = extract('appId');
        authDomain = extract('authDomain');
        storageBucket = extract('storageBucket');
        messagingSenderId = extract('messagingSenderId');
      }

      if (!apiKey || !projectId) {
        setAuthError('could not find apiKey or projectId in the snippet.');
        return;
      }

      const finalConfig: FirebaseConfig = {
        apiKey,
        projectId,
        appId,
        authDomain: authDomain || `${projectId}.firebaseapp.com`,
        storageBucket: storageBucket || `${projectId}.firebasestorage.app`,
        messagingSenderId
      };

      saveFirebaseConfig(finalConfig);
      setAuthError(null);
      setSaveToast(true);
      setTimeout(() => setSaveToast(false), 2000);
    } catch {
      setAuthError('invalid configuration snippet.');
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      if (isSignUpMode) {
        await signUpWithEmail(emailInput.trim(), passInput);
      } else {
        await signInWithEmail(emailInput.trim(), passInput);
      }
    } catch (err: unknown) {
      const e = err as Error;
      setAuthError(e.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGuestSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInAsGuest();
    } catch (err: unknown) {
      const e = err as Error;
      setAuthError(e.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const error = err as Error;
      if (error.message.includes('auth/configuration-not-found') || error.message.includes('operation-not-allowed')) {
        setAuthError('google sign-in provider is not enabled yet in your firebase console (authentication > sign-in method > google).');
      } else if (error.message.includes('auth/popup-closed-by-user')) {
        setAuthError('sign-in window was closed before completing.');
      } else {
        setAuthError(error.message);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUploadLocal = async () => {
    try {
      const count = await uploadLocalDataToCloud();
      setUploadSuccessMsg(`synced ${count} records to cloud database!`);
      setTimeout(() => setUploadSuccessMsg(null), 3000);
    } catch (err: unknown) {
      const e = err as Error;
      setAuthError(e.message);
    }
  };

  const handleExportJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(sessions, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `eepy_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-container" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">settings & sync</h2>
            <span className="modal-subtitle">preferences, cloud sync & hosting</span>
          </div>
          <button className="btn-icon" onClick={onClose} aria-label="close">
            <X size={18} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="settings-tabs">
          <button
            className={`tab-btn ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
          >
            <Target size={14} />
            <span>goals</span>
          </button>
          <button
            className={`tab-btn ${activeTab === 'cloud' ? 'active' : ''}`}
            onClick={() => setActiveTab('cloud')}
          >
            <Cloud size={14} />
            <span>cloud db</span>
          </button>
          <button
            className={`tab-btn ${activeTab === 'export' ? 'active' : ''}`}
            onClick={() => setActiveTab('export')}
          >
            <Sheet size={14} />
            <span>export</span>
          </button>
          <button
            className={`tab-btn ${activeTab === 'hosting' ? 'active' : ''}`}
            onClick={() => setActiveTab('hosting')}
          >
            <Globe size={14} />
            <span>free hosting</span>
          </button>
        </div>

        <div className="modal-scroll-body">
          {activeTab === 'cloud' && (
            <div className="tab-pane">
              {user ? (
                <div className="setting-card">
                  <div className="card-header-icon">
                    <Cloud size={20} className="sheets-green-icon" />
                    <div>
                      <h3 className="setting-label">connected to cloud firestore</h3>
                      <p className="setting-desc">your sleep logs sync in real time across phone and computer</p>
                    </div>
                  </div>

                  <div className="user-profile-badge">
                    <UserCheck size={16} color="var(--accent-primary)" />
                    <div className="profile-text-wrap">
                      <span className="profile-type">
                        {user.isAnonymous ? 'private guest session' : 'signed in account'}
                      </span>
                      <span className="profile-id mono">
                        {user.email || `id: ${user.uid.slice(0, 16)}...`}
                      </span>
                    </div>
                  </div>

                  {uploadSuccessMsg && (
                    <div className="save-toast">
                      <Check size={14} />
                      <span>{uploadSuccessMsg}</span>
                    </div>
                  )}

                  <div className="data-actions-grid">
                    <button className="btn-secondary data-btn" onClick={handleUploadLocal}>
                      <UploadCloud size={15} />
                      <span>upload local sleep logs to cloud</span>
                    </button>

                    <button className="btn-secondary data-btn danger-text" onClick={logout}>
                      <LogOut size={15} />
                      <span>sign out of cloud database</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {isFirebaseConfigured ? (
                    <div className="setting-card">
                      <div className="card-header-icon">
                        <Cloud size={20} className="sheets-green-icon" />
                        <div>
                          <h3 className="setting-label">cloud database sign in</h3>
                          <p className="setting-desc">store sleep logs safely in google firestore</p>
                        </div>
                      </div>

                      <button
                        className="google-oauth-btn"
                        onClick={handleGoogleSignIn}
                        disabled={authLoading}
                        style={{ marginTop: '0.5rem' }}
                      >
                        <GoogleIcon size={18} />
                        <span>{authLoading ? 'signing in with google...' : 'continue with google'}</span>
                      </button>

                      <div className="or-divider">
                        <span>or without google</span>
                      </div>

                      <button
                        className="btn-secondary"
                        onClick={handleGuestSignIn}
                        disabled={authLoading}
                        style={{ justifyContent: 'center' }}
                      >
                        <Key size={15} />
                        <span>{authLoading ? 'signing in...' : '1-tap private guest login'}</span>
                      </button>

                      <div className="or-divider">
                        <span>or with email</span>
                      </div>

                      <form onSubmit={handleAuthSubmit} className="auth-form">
                        <div className="form-group">
                          <label className="input-title">email</label>
                          <input
                            type="email"
                            className="url-input"
                            placeholder="you@example.com"
                            value={emailInput}
                            onChange={e => setEmailInput(e.target.value)}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label className="input-title">password</label>
                          <input
                            type="password"
                            className="url-input"
                            placeholder="••••••••"
                            value={passInput}
                            onChange={e => setPassInput(e.target.value)}
                            required
                          />
                        </div>

                        {authError && (
                          <div className="auth-error-msg">
                            <span>{authError}</span>
                          </div>
                        )}

                        <button
                          type="submit"
                          className="btn-secondary"
                          style={{ justifyContent: 'center' }}
                          disabled={authLoading}
                        >
                          {authLoading
                            ? 'processing...'
                            : isSignUpMode
                            ? 'create account & sync'
                            : 'sign in to cloud'}
                        </button>

                        <button
                          type="button"
                          className="toggle-auth-btn"
                          onClick={() => setIsSignUpMode(!isSignUpMode)}
                        >
                          {isSignUpMode
                            ? 'already have an account? sign in'
                            : "don't have an account? sign up"}
                        </button>
                      </form>
                    </div>
                  ) : (
                    <div className="setting-card">
                      <div className="card-header-icon">
                        <Cloud size={20} className="sheets-green-icon" />
                        <div>
                          <h3 className="setting-label">connect google firestore</h3>
                          <p className="setting-desc">free real-time cloud database by google</p>
                        </div>
                      </div>

                      <div className="form-group" style={{ marginTop: '0.5rem' }}>
                        <label className="input-title">paste firebase config snippet or json</label>
                        <textarea
                          className="url-input"
                          rows={3}
                          placeholder={'{\n  "apiKey": "AIzaSy...",\n  "projectId": "my-eepy-app"\n}'}
                          value={configPasteInput}
                          onChange={e => setConfigPasteInput(e.target.value)}
                        />
                      </div>

                      {authError && (
                        <div className="auth-error-msg">
                          <span>{authError}</span>
                        </div>
                      )}

                      <button className="btn-primary" onClick={handleParseAndSaveConfig}>
                        <span>connect cloud database</span>
                      </button>
                    </div>
                  )}

                  {/* 2-min Firebase setup instructions */}
                  <div className="guide-card">
                    <h4 className="guide-title">
                      <HelpCircle size={15} />
                      <span>how to create your free firestore db (2 minutes):</span>
                    </h4>
                    <ol className="guide-steps">
                      <li>go to <a href="https://console.firebase.google.com" target="_blank" rel="noreferrer">console.firebase.google.com</a></li>
                      <li>click <strong>add project</strong> (name it <em>eepy</em>)</li>
                      <li>in sidebar, click <strong>build &gt; firestore database</strong> &gt; <strong>create database</strong></li>
                      <li>under <strong>project settings</strong> (gear icon) &gt; click web app (<code>&lt;/&gt;</code>) to copy your config snippet</li>
                      <li>paste the snippet in the box above!</li>
                    </ol>

                    <button className="btn-secondary copy-code-btn" onClick={handleCopyRules}>
                      {copiedRules ? <Check size={14} color="#10B981" /> : <Copy size={14} />}
                      <span>{copiedRules ? 'copied firestore security rules!' : 'copy private security rules'}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'general' && (
            <div className="tab-pane">
              {/* Sleep Goal Slider */}
              <div className="setting-card">
                <div className="setting-header-row">
                  <div>
                    <label className="setting-label">daily sleep target</label>
                    <span className="setting-desc">recommended: 7 to 9 hours</span>
                  </div>
                  <div className="target-badge mono">{targetHours.toFixed(1)} hrs</div>
                </div>
                <input
                  type="range"
                  min="5"
                  max="11"
                  step="0.5"
                  className="range-slider"
                  value={targetHours}
                  onChange={e => setTargetHours(parseFloat(e.target.value))}
                />
                <div className="slider-labels">
                  <span>5h</span>
                  <span>7h</span>
                  <span>8h (ideal)</span>
                  <span>9h</span>
                  <span>11h</span>
                </div>
              </div>

              {/* Data & Demo Management */}
              <div className="setting-card">
                <label className="setting-label">data management</label>
                <span className="setting-desc">explore with realistic data or back up your history</span>
                
                <div className="data-actions-grid">
                  <button
                    className="btn-secondary data-btn"
                    onClick={() => {
                      if (window.confirm('load 30 days of realistic sample sleep data?')) {
                        loadDemoData();
                      }
                    }}
                  >
                    <Database size={15} />
                    <span>load 30-day demo data</span>
                  </button>

                  <button className="btn-secondary data-btn" onClick={handleExportJson}>
                    <span>export json backup</span>
                  </button>

                  <button
                    className="btn-secondary data-btn danger-text"
                    onClick={() => {
                      if (window.confirm('are you sure you want to clear all sleep records?')) {
                        clearAllData();
                      }
                    }}
                  >
                    <span>clear all data</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'export' && (
            <div className="tab-pane">
              <div className="setting-card">
                <div className="card-header-icon">
                  <Sheet size={20} className="sheets-green-icon" />
                  <div>
                    <h3 className="setting-label">export to google sheets</h3>
                    <p className="setting-desc">view and analyze your sleep history in google sheets.</p>
                  </div>
                </div>

                {copiedTable && (
                  <div className="save-toast" style={{ margin: '0.5rem 0' }}>
                    <Check size={14} />
                    <span>copied table! paste directly into your google sheet</span>
                  </div>
                )}

                <div className="data-actions-grid" style={{ marginTop: '0.85rem' }}>
                  <button className="btn-primary data-btn" onClick={handleDownloadCsv}>
                    <Download size={16} />
                    <span>download csv for google sheets</span>
                  </button>

                  <button className="btn-secondary data-btn" onClick={handleCopyTable}>
                    {copiedTable ? <Check size={15} color="#10B981" /> : <Copy size={15} />}
                    <span>copy formatted table (paste into sheets)</span>
                  </button>

                  <a
                    href="https://sheets.new"
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary data-btn"
                    style={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    <ExternalLink size={15} />
                    <span>open new blank google sheet (sheets.new)</span>
                  </a>
                </div>
              </div>

              {/* Raw JSON backup & database reset */}
              <div className="setting-card">
                <label className="setting-label">data backup & reset</label>
                <span className="setting-desc">export a raw json backup or reset records</span>

                <div className="data-actions-grid" style={{ marginTop: '0.85rem' }}>
                  <button
                    className="btn-secondary data-btn"
                    onClick={() => {
                      if (window.confirm('load sample 30-day sleep records?')) {
                        loadDemoData();
                      }
                    }}
                  >
                    <span>load 30-day demo data</span>
                  </button>

                  <button className="btn-secondary data-btn" onClick={handleExportJson}>
                    <span>export json backup</span>
                  </button>

                  <button
                    className="btn-secondary data-btn danger-text"
                    onClick={() => {
                      if (window.confirm('are you sure you want to clear all sleep records?')) {
                        clearAllData();
                      }
                    }}
                  >
                    <span>clear all data</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'hosting' && (
            <div className="tab-pane">
              <div className="setting-card">
                <div className="card-header-icon">
                  <Globe size={20} className="globe-icon" />
                  <div>
                    <h3 className="setting-label">where & how to host for free</h3>
                    <p className="setting-desc">deploy in under 2 minutes so you can open it on your phone anytime from anywhere.</p>
                  </div>
                </div>

                <div className="hosting-option">
                  <div className="hosting-option-header">
                    <strong>1. firebase hosting (100% free — unified with database!)</strong>
                    <span className="free-tag">free forever</span>
                  </div>
                  <p className="hosting-desc">
                    host on the exact same google project as your firestore database. run <code>npx firebase deploy</code> to get a free <code>*.web.app</code> domain!
                  </p>
                </div>

                <div className="hosting-option">
                  <div className="hosting-option-header">
                    <strong>2. vercel (100% free)</strong>
                    <span className="free-tag">free forever</span>
                  </div>
                  <p className="hosting-desc">
                    connect your github repo to <a href="https://vercel.com" target="_blank" rel="noreferrer">vercel.com</a> or run <code>npx vercel</code> in your project folder. instant https url provided!
                  </p>
                </div>

                <div className="hosting-option">
                  <div className="hosting-option-header">
                    <strong>3. netlify (100% free)</strong>
                    <span className="free-tag">free</span>
                  </div>
                  <p className="hosting-desc">
                    drag and drop your <code>dist</code> folder into <a href="https://netlify.com" target="_blank" rel="noreferrer">netlify.com</a> or link your github repo for instant auto-deploy.
                  </p>
                </div>

                <div className="hosting-option">
                  <div className="hosting-option-header">
                    <strong>4. add to phone home screen (pwa)</strong>
                    <span className="free-tag">native app</span>
                  </div>
                  <p className="hosting-desc">
                    once hosted, open the url on your mobile phone:
                    <br />• <strong>iphone (safari):</strong> tap share icon &gt; <em>add to home screen</em>.
                    <br />• <strong>android (chrome):</strong> tap 3 dots &gt; <em>add to home screen</em>.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {saveToast && (
          <div className="save-toast">
            <Check size={14} />
            <span>settings saved!</span>
          </div>
        )}

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>
            close
          </button>
          <button className="btn-primary flex-1" onClick={handleSave}>
            save preferences
          </button>
        </div>
      </div>

      <style>{`
        .modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 60;
          background: rgba(21, 69, 64, 0.45);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding: 0;
        }

        @media (min-width: 600px) {
          .modal-backdrop {
            align-items: center;
            padding: 1.5rem;
          }
        }

        .modal-container {
          background: #FFFFFF;
          border: 2px solid var(--border-medium);
          border-radius: 28px 28px 0 0;
          width: 100%;
          max-width: 440px;
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 -8px 40px rgba(21, 69, 64, 0.2);
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        @media (min-width: 600px) {
          .modal-container {
            border-radius: 28px;
          }
        }

        .modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .modal-title {
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .modal-subtitle {
          font-size: 0.82rem;
          color: var(--text-secondary);
          font-weight: 600;
        }

        .settings-tabs {
          display: flex;
          background: #F4FAF8;
          border-radius: var(--radius-full);
          padding: 0.25rem;
          border: 1.5px solid var(--border-medium);
        }

        .tab-btn {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.35rem;
          padding: 0.5rem 0.2rem;
          border-radius: var(--radius-full);
          font-size: 0.78rem;
          font-weight: 700;
          color: var(--text-secondary);
          background: transparent;
        }

        .tab-btn.active {
          background: var(--accent-primary);
          color: #FFFFFF;
          box-shadow: 0 2px 8px rgba(41, 163, 150, 0.3);
        }

        .modal-scroll-body {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          overflow-y: auto;
          max-height: 52vh;
        }

        .tab-pane {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .setting-card {
          background: #FFFFFF;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-md);
          padding: 1rem;
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
          box-shadow: var(--shadow-soft);
        }

        .setting-header-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .setting-label {
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .setting-desc {
          font-size: 0.75rem;
          color: var(--text-muted);
          display: block;
        }

        .target-badge {
          background: var(--card-mint);
          border: 1.5px solid var(--card-mint-border);
          color: var(--accent-primary);
          font-size: 0.95rem;
          font-weight: 800;
          padding: 0.3rem 0.65rem;
          border-radius: var(--radius-full);
        }

        .range-slider {
          width: 100%;
          accent-color: var(--accent-primary);
          margin-top: 0.5rem;
        }

        .slider-labels {
          display: flex;
          justify-content: space-between;
          font-size: 0.7rem;
          color: var(--text-muted);
          font-weight: 600;
        }

        .data-actions-grid {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          margin-top: 0.35rem;
        }

        .data-btn {
          justify-content: center;
          font-size: 0.82rem;
          padding: 0.6rem;
        }

        .danger-text {
          color: #EF4444;
          border-color: #FECACA;
          background: #FEF2F2;
        }

        .danger-text:hover {
          background: #FEE2E2;
        }

        .card-header-icon {
          display: flex;
          gap: 0.75rem;
          align-items: flex-start;
        }

        .sheets-green-icon {
          color: var(--accent-primary);
          flex-shrink: 0;
          margin-top: 2px;
        }

        .globe-icon {
          color: var(--accent-primary);
          flex-shrink: 0;
          margin-top: 2px;
        }

        .input-title {
          font-size: 0.78rem;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 0.3rem;
          display: block;
        }

        .url-input {
          width: 100%;
          background: #F8FCFB;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-md);
          color: var(--text-primary);
          padding: 0.65rem;
          font-size: 0.82rem;
          outline: none;
        }

        .url-input:focus {
          border-color: var(--accent-primary);
        }

        .toggle-label {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.8rem;
          color: var(--text-secondary);
          cursor: pointer;
          margin-top: 0.25rem;
          font-weight: 600;
        }

        .guide-card {
          background: #F8FCFB;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-md);
          padding: 1rem;
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
        }

        .guide-title {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          font-size: 0.82rem;
          color: var(--text-primary);
          font-weight: 700;
        }

        .guide-steps {
          padding-left: 1.2rem;
          font-size: 0.78rem;
          color: var(--text-secondary);
          line-height: 1.6;
        }

        .guide-steps a {
          color: var(--accent-primary);
          text-decoration: underline;
        }

        .copy-code-btn {
          width: 100%;
          justify-content: center;
          font-size: 0.8rem;
          padding: 0.6rem;
        }

        .hosting-option {
          padding: 0.6rem 0;
          border-bottom: 1px solid var(--border-subtle);
        }

        .hosting-option:last-child {
          border-bottom: none;
        }

        .hosting-option-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 0.85rem;
          color: var(--text-primary);
          margin-bottom: 0.25rem;
        }

        .free-tag {
          font-size: 0.7rem;
          padding: 2px 6px;
          border-radius: 4px;
          background: #D1FAE5;
          color: #065F46;
          font-weight: 700;
        }

        .hosting-desc {
          font-size: 0.78rem;
          color: var(--text-secondary);
          line-height: 1.45;
        }

        .hosting-desc code {
          background: var(--card-mint);
          padding: 1px 4px;
          border-radius: 4px;
          font-family: monospace;
          color: var(--accent-primary);
        }

        .hosting-desc a {
          color: var(--accent-primary);
        }

        .save-toast {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          background: #D1FAE5;
          border: 1px solid #A7F3D0;
          color: #065F46;
          padding: 0.5rem 0.75rem;
          border-radius: var(--radius-sm);
          font-size: 0.82rem;
          justify-content: center;
          font-weight: 700;
        }

        .user-profile-badge {
          display: flex;
          align-items: center;
          gap: 0.65rem;
          background: var(--card-mint);
          border: 1.5px solid var(--card-mint-border);
          border-radius: var(--radius-md);
          padding: 0.75rem 0.9rem;
          margin-top: 0.25rem;
        }

        .profile-text-wrap {
          display: flex;
          flex-direction: column;
          gap: 0.1rem;
        }

        .profile-type {
          font-size: 0.72rem;
          font-weight: 700;
          color: var(--accent-primary);
          text-transform: lowercase;
        }

        .profile-id {
          font-size: 0.8rem;
          color: var(--text-primary);
          font-weight: 600;
        }

        .or-divider {
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          text-align: center;
          margin: 0.5rem 0;
          font-size: 0.75rem;
          color: var(--text-muted);
          font-weight: 600;
        }

        .or-divider::before,
        .or-divider::after {
          content: '';
          flex: 1;
          height: 1px;
          background: var(--border-subtle);
          margin: 0 0.5rem;
        }

        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
        }

        .auth-error-msg {
          background: #FEF2F2;
          border: 1px solid #FECACA;
          color: #DC2626;
          font-size: 0.76rem;
          padding: 0.45rem 0.65rem;
          border-radius: var(--radius-sm);
          font-weight: 600;
        }

        .toggle-auth-btn {
          background: none;
          border: none;
          font-size: 0.76rem;
          color: var(--accent-primary);
          cursor: pointer;
          padding: 0.3rem 0;
          text-decoration: underline;
          text-align: center;
        }

        .modal-footer {
          display: flex;
          gap: 0.75rem;
          margin-top: 0.25rem;
        }

        .flex-1 {
          flex: 1;
        }
      `}</style>
    </div>
  );
};
