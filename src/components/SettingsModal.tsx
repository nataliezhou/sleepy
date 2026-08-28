import React, { useState } from 'react';
import { X, Sheet, Check, Copy, Download, ExternalLink, Moon, Sun, Sliders, Plus, Minus } from 'lucide-react';
import { useSleep } from '../context/SleepContext';
import { downloadCsvFile, copyForGoogleSheets } from '../utils/googleSheets';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const {
    settings,
    updateSettings,
    clearAllData,
    sessions
  } = useSleep();

  const [targetHours, setTargetHours] = useState(settings.targetHours);
  const [darkMode, setDarkMode] = useState(Boolean(settings.darkMode));
  const [copiedTable, setCopiedTable] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'export'>('general');
  const [saveToast, setSaveToast] = useState(false);

  if (!isOpen) return null;

  const handleToggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    updateSettings({ darkMode: next });
  };

  const handleSave = () => {
    updateSettings({
      targetHours,
      darkMode
    });
    setSaveToast(true);
    setTimeout(() => {
      setSaveToast(false);
      onClose();
    }, 600);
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

  const handleExportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(sessions, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `eepy_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const adjustTarget = (delta: number) => {
    setTargetHours(prev => {
      const next = Math.round((prev + delta) * 2) / 2;
      return Math.min(12, Math.max(4, next));
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-container" onClick={e => e.stopPropagation()}>
        {/* Modal Drag Bar for mobile touch feel */}
        <div className="modal-drag-indicator">
          <div className="drag-pill"></div>
        </div>

        {/* Modal Header */}
        <div className="modal-header">
          <div className="header-title-col">
            <h2 className="modal-title">settings</h2>
            <span className="modal-subtitle">customize preferences & goals</span>
          </div>
          <button className="btn-icon" onClick={onClose} aria-label="close">
            <X size={18} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="settings-tabs">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
          >
            <Sliders size={14} />
            <span>preferences</span>
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'export' ? 'active' : ''}`}
            onClick={() => setActiveTab('export')}
          >
            <Sheet size={14} />
            <span>export data</span>
          </button>
        </div>

        {/* Smooth Touch-Scrollable Body */}
        <div className="modal-scroll-body">
          {activeTab === 'general' && (
            <div className="tab-pane">
              {/* Auto Schedule Theme Toggle Card */}
              <div className="setting-card">
                <div className="theme-toggle-row">
                  <div className="theme-text-col">
                    <div className="card-header-icon" style={{ marginBottom: 0 }}>
                      {darkMode ? <Moon size={18} color="var(--accent-primary)" /> : <Sun size={18} color="#D97706" />}
                      <div>
                        <h3 className="setting-label">dark mode</h3>
                        <p className="setting-desc">auto switches at 7:00 am (day) & 8:00 pm (night)</p>
                      </div>
                    </div>
                  </div>

                  <button
                    className={`cute-toggle-switch ${darkMode ? 'active' : ''}`}
                    onClick={handleToggleDarkMode}
                    type="button"
                    role="switch"
                    aria-checked={darkMode}
                  >
                    <span className="toggle-thumb">
                      {darkMode ? '🌙' : '☀️'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Mobile-Optimized Daily Sleep Target Card */}
              <div className="setting-card target-setting-card">
                <div className="setting-header-row">
                  <div>
                    <label className="setting-label">daily sleep target</label>
                    <span className="setting-desc">recommended: 7.5 to 8.5 hours</span>
                  </div>

                  {/* Touch Stepper [- / +] */}
                  <div className="stepper-control-group">
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => adjustTarget(-0.5)}
                      aria-label="Decrease sleep target"
                    >
                      <Minus size={15} />
                    </button>
                    <span className="target-badge mono">{targetHours.toFixed(1)} hrs</span>
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => adjustTarget(0.5)}
                      aria-label="Increase sleep target"
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>

                {/* Quick Touch Preset Pills */}
                <div className="preset-pills-row">
                  {[6.5, 7.0, 7.5, 8.0, 8.5, 9.0].map(val => (
                    <button
                      key={val}
                      type="button"
                      className={`preset-pill ${targetHours === val ? 'active' : ''}`}
                      onClick={() => setTargetHours(val)}
                    >
                      {val === 8.0 ? '8.0h (ideal)' : `${val.toFixed(1)}h`}
                    </button>
                  ))}
                </div>

                {/* Range Slider with Touch-Action Fix */}
                <div className="slider-container">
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
                    <span>8h</span>
                    <span>9h</span>
                    <span>11h</span>
                  </div>
                </div>
              </div>

              {/* Data Management */}
              <div className="setting-card">
                <label className="setting-label">data management</label>
                <span className="setting-desc">backup or clear your sleep history</span>
                
                <div className="data-actions-grid" style={{ marginTop: '0.85rem' }}>
                  <button type="button" className="btn-secondary data-btn" onClick={handleExportJson}>
                    <Download size={14} />
                    <span>export json backup</span>
                  </button>

                  <button
                    type="button"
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
                    <p className="setting-desc">view and analyze your sleep history in spreadsheets</p>
                  </div>
                </div>

                {copiedTable && (
                  <div className="save-toast" style={{ margin: '0.5rem 0' }}>
                    <Check size={14} />
                    <span>copied table! paste directly into your google sheet</span>
                  </div>
                )}

                <div className="data-actions-grid" style={{ marginTop: '0.85rem' }}>
                  <button type="button" className="btn-primary data-btn" onClick={handleDownloadCsv}>
                    <Download size={16} />
                    <span>download csv for google sheets</span>
                  </button>

                  <button type="button" className="btn-secondary data-btn" onClick={handleCopyTable}>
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

              {/* Raw JSON backup */}
              <div className="setting-card">
                <label className="setting-label">offline json backup</label>
                <span className="setting-desc">download an offline copy of your logs</span>

                <div className="data-actions-grid" style={{ marginTop: '0.85rem' }}>
                  <button type="button" className="btn-secondary data-btn" onClick={handleExportJson}>
                    <Download size={14} />
                    <span>download backup.json</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {saveToast && (
          <div className="save-toast">
            <Check size={14} />
            <span>preferences saved!</span>
          </div>
        )}

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onClose}>
            close
          </button>
          <button type="button" className="btn-primary flex-1" onClick={handleSave}>
            save preferences
          </button>
        </div>
      </div>

      <style>{`
        .modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 60;
          background: rgba(11, 27, 50, 0.55);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding: 0;
          overscroll-behavior: contain;
          touch-action: none;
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
          max-width: 460px;
          max-height: 85vh;
          height: auto;
          display: flex;
          flex-direction: column;
          box-shadow: 0 -12px 48px rgba(11, 27, 50, 0.25);
          padding: 0.75rem 1.25rem 1.25rem;
          overflow: hidden;
          touch-action: pan-y;
        }

        @media (min-width: 600px) {
          .modal-container {
            border-radius: 28px;
            padding: 1.5rem;
            max-height: 88vh;
          }
        }

        .modal-drag-indicator {
          display: flex;
          justify-content: center;
          padding-bottom: 0.5rem;
        }

        @media (min-width: 600px) {
          .modal-drag-indicator {
            display: none;
          }
        }

        .drag-pill {
          width: 38px;
          height: 4px;
          border-radius: var(--radius-full);
          background: var(--border-medium);
        }

        .modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 0.9rem;
        }

        .header-title-col {
          display: flex;
          flex-direction: column;
        }

        .modal-title {
          font-size: 1.3rem;
          font-weight: 700;
          color: var(--text-primary);
          letter-spacing: -0.02em;
        }

        .modal-subtitle {
          font-size: 0.8rem;
          color: var(--text-secondary);
          font-weight: 600;
        }

        .settings-tabs {
          display: flex;
          gap: 0.35rem;
          background: #F4FAF8;
          padding: 0.3rem;
          border-radius: var(--radius-full);
          margin-bottom: 1rem;
          border: 1.5px solid var(--border-medium);
          flex-shrink: 0;
        }

        .tab-btn {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          padding: 0.5rem 0.75rem;
          border-radius: var(--radius-full);
          font-size: 0.82rem;
          font-weight: 700;
          color: var(--text-secondary);
          border: none;
          background: transparent;
          cursor: pointer;
          transition: all var(--transition-fast);
          -webkit-tap-highlight-color: transparent;
        }

        .tab-btn.active {
          background: #FFFFFF;
          color: var(--text-primary);
          box-shadow: 0 2px 8px rgba(11, 27, 50, 0.08);
        }

        .modal-scroll-body {
          flex: 1 1 auto;
          min-height: 0;
          overflow-y: auto;
          -webkit-overflow-scrolling: touch;
          overscroll-behavior: contain;
          padding-right: 0.2rem;
          display: flex;
          flex-direction: column;
          gap: 0.95rem;
          touch-action: pan-y;
        }

        .tab-pane {
          display: flex;
          flex-direction: column;
          gap: 0.95rem;
        }

        .setting-card {
          background: #F8FCFB;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-lg);
          padding: 1rem 1.1rem;
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
        }

        .theme-toggle-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
        }

        .theme-text-col {
          flex: 1;
        }

        .card-header-icon {
          display: flex;
          align-items: flex-start;
          gap: 0.75rem;
        }

        .setting-label {
          font-size: 0.92rem;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 0.15rem;
        }

        .setting-desc {
          font-size: 0.78rem;
          color: var(--text-secondary);
          line-height: 1.35;
        }

        .cute-toggle-switch {
          width: 52px;
          height: 30px;
          border-radius: var(--radius-full);
          background: #E2ECE9;
          border: 2px solid var(--border-medium);
          position: relative;
          cursor: pointer;
          transition: all var(--transition-smooth);
          padding: 2px;
          flex-shrink: 0;
          -webkit-tap-highlight-color: transparent;
        }

        .cute-toggle-switch.active {
          background: var(--accent-primary);
          border-color: var(--accent-primary);
        }

        .toggle-thumb {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #FFFFFF;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.72rem;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
          transition: transform var(--transition-smooth);
          transform: translateX(0);
        }

        .cute-toggle-switch.active .toggle-thumb {
          transform: translateX(22px);
        }

        /* Target Setting Card Details */
        .setting-header-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
        }

        .stepper-control-group {
          display: flex;
          align-items: center;
          gap: 0.35rem;
        }

        .stepper-btn {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #FFFFFF;
          border: 1.5px solid var(--border-medium);
          color: var(--text-primary);
          cursor: pointer;
          transition: all var(--transition-fast);
          -webkit-tap-highlight-color: transparent;
          touch-action: manipulation;
        }

        .stepper-btn:active {
          transform: scale(0.92);
          background: var(--border-subtle);
        }

        .target-badge {
          background: var(--card-mint);
          color: var(--accent-primary);
          border: 1.5px solid var(--card-mint-border);
          padding: 0.25rem 0.6rem;
          border-radius: var(--radius-full);
          font-size: 0.84rem;
          font-weight: 800;
          min-width: 68px;
          text-align: center;
        }

        .preset-pills-row {
          display: flex;
          flex-wrap: wrap;
          gap: 0.35rem;
          margin-top: 0.25rem;
        }

        .preset-pill {
          padding: 0.3rem 0.6rem;
          border-radius: var(--radius-full);
          background: #FFFFFF;
          border: 1.5px solid var(--border-medium);
          font-size: 0.76rem;
          font-weight: 700;
          color: var(--text-secondary);
          cursor: pointer;
          transition: all var(--transition-fast);
          -webkit-tap-highlight-color: transparent;
          touch-action: manipulation;
        }

        .preset-pill.active {
          background: var(--card-mint);
          border-color: var(--accent-primary);
          color: var(--accent-primary);
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
        }

        .slider-container {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
          margin-top: 0.25rem;
        }

        .range-slider {
          -webkit-appearance: none;
          appearance: none;
          width: 100%;
          height: 8px;
          border-radius: var(--radius-full);
          background: #DFEAE7;
          outline: none;
          cursor: pointer;
          touch-action: pan-x;
          margin: 0.5rem 0 0.25rem;
        }

        .range-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: var(--accent-primary);
          border: 3px solid #FFFFFF;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
          cursor: pointer;
          touch-action: pan-x;
        }

        .range-slider::-moz-range-thumb {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: var(--accent-primary);
          border: 3px solid #FFFFFF;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
          cursor: pointer;
        }

        .slider-labels {
          display: flex;
          justify-content: space-between;
          font-size: 0.72rem;
          color: var(--text-muted);
          font-weight: 600;
          padding: 0 2px;
        }

        .data-actions-grid {
          display: flex;
          flex-direction: column;
          gap: 0.55rem;
        }

        .data-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.45rem;
          padding: 0.65rem 1rem;
          font-size: 0.84rem;
          -webkit-tap-highlight-color: transparent;
        }

        .danger-text {
          color: #DC2626 !important;
        }

        .sheets-green-icon {
          color: #10B981;
          flex-shrink: 0;
          margin-top: 2px;
        }

        .save-toast {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          background: #D1FAE5;
          color: #065F46;
          border: 1px solid #A7F3D0;
          padding: 0.55rem 0.85rem;
          border-radius: var(--radius-md);
          font-size: 0.82rem;
          font-weight: 700;
          margin-top: 0.4rem;
          flex-shrink: 0;
        }

        .modal-footer {
          display: flex;
          gap: 0.75rem;
          margin-top: 0.9rem;
          padding-top: 0.85rem;
          border-top: 1.5px solid var(--border-subtle);
          flex-shrink: 0;
        }
      `}</style>
    </div>
  );
};
