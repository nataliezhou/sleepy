import React from 'react';
import { Flame, Sheet } from 'lucide-react';
import { useSleep } from '../context/SleepContext';

interface HeaderProps {
  onOpenSettings: () => void;
  onOpenSheets: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSettings, onOpenSheets }) => {
  const { sessions, settings, user } = useSleep();

  const calculateStreak = (): number => {
    if (sessions.length === 0) return 0;
    const dates = Array.from(new Set(
      sessions.map(s => new Date(s.endTime).toDateString())
    )).map(d => new Date(d).getTime()).sort((a, b) => b - a);

    let streak = 0;
    const oneDayMs = 24 * 60 * 60 * 1000;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayMs = today.getTime();
    
    if (dates.length > 0) {
      const diffFromToday = Math.floor((todayMs - dates[0]) / oneDayMs);
      if (diffFromToday <= 1) {
        streak = 1;
        for (let i = 1; i < dates.length; i++) {
          const diff = Math.floor((dates[i - 1] - dates[i]) / oneDayMs);
          if (diff === 1) streak++;
          else break;
        }
      }
    }
    return streak;
  };

  const streak = calculateStreak();
  const hasSheetsWebhook = Boolean(settings.sheetsWebhookUrl);
  const isCloudActive = Boolean(user);

  return (
    <header className="app-header">
      <div className="header-greeting-block">
        <div className="title-row">
          <h1 className="logo-title">sleep tracker</h1>
          <span className="sparkle-deco">✨</span>
          {isCloudActive && (
            <span className="cloud-active-pill" title="connected to cloud database">
              <span className="cloud-dot"></span>
              <span>cloud</span>
            </span>
          )}
        </div>
        <p className="header-sub">ready to get cozy?</p>
      </div>

      <div className="header-actions">
        {streak > 0 && (
          <div className="streak-pill" title={`${streak} consecutive days tracked`}>
            <Flame size={14} className="flame-icon" />
            <span>{streak}d</span>
          </div>
        )}

        <button
          className={`btn-icon round-action-btn ${hasSheetsWebhook ? 'sheets-active' : ''}`}
          onClick={onOpenSheets}
          title={hasSheetsWebhook ? "google sheets connected" : "connect google sheets"}
          aria-label="google sheets"
        >
          <Sheet size={18} />
          {hasSheetsWebhook && <span className="active-dot"></span>}
        </button>

        {/* Mascot Avatar Button (matching circular avatar in reference) */}
        <button
          className="avatar-btn"
          onClick={onOpenSettings}
          title="settings & goals"
          aria-label="settings"
        >
          <img src="/moon-icon.svg" alt="eepy mascot" className="avatar-img" />
        </button>
      </div>

      <style>{`
        .app-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1.25rem 1.25rem 0.5rem;
          background: #FFFFFF;
          position: sticky;
          top: 0;
          z-index: 20;
        }

        .header-greeting-block {
          display: flex;
          flex-direction: column;
        }

        .title-row {
          display: flex;
          align-items: center;
          gap: 0.35rem;
        }

        .logo-title {
          font-size: 1.55rem;
          font-weight: 700;
          line-height: 1;
          color: var(--text-primary);
          letter-spacing: -0.02em;
        }

        .sparkle-deco {
          font-size: 1.2rem;
          color: var(--accent-sun);
        }

        .cloud-active-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          padding: 0.2rem 0.5rem;
          border-radius: var(--radius-full);
          background: #E2F5F2;
          border: 1px solid #BCE5DD;
          font-size: 0.68rem;
          color: var(--accent-primary);
          font-weight: 700;
          letter-spacing: 0.02em;
          margin-left: 0.2rem;
        }

        .cloud-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #10B981;
          box-shadow: 0 0 6px #10B981;
        }

        .header-sub {
          font-size: 0.85rem;
          color: var(--text-secondary);
          font-weight: 600;
          margin-top: 0.2rem;
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 0.45rem;
        }

        .streak-pill {
          display: flex;
          align-items: center;
          gap: 0.25rem;
          padding: 0.35rem 0.65rem;
          background: var(--card-butter);
          border: 1.5px solid var(--card-butter-border);
          border-radius: var(--radius-full);
          color: #B45309;
          font-size: 0.78rem;
          font-weight: 700;
        }

        .flame-icon {
          color: var(--accent-sun);
        }

        .round-action-btn {
          width: 40px;
          height: 40px;
          position: relative;
        }

        .round-action-btn.sheets-active {
          background: #D7F3ED;
          border-color: #85DACB;
          color: #1A7F73;
        }

        .active-dot {
          position: absolute;
          top: 5px;
          right: 5px;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #10B981;
          border: 1.5px solid #FFFFFF;
        }

        .avatar-btn {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          background: var(--card-mint);
          border: 2px solid var(--card-mint-border);
          padding: 3px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all var(--transition-fast);
        }

        .avatar-btn:hover {
          transform: scale(1.06);
          border-color: var(--accent-primary);
        }

        .avatar-img {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          object-fit: cover;
        }
      `}</style>
    </header>
  );
};
