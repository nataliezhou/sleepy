import React, { useState, useEffect } from 'react';
import { Moon, Sun, Sparkles, Play } from 'lucide-react';
import { useSleep } from '../context/SleepContext';
import { formatDuration, formatIsoTime, formatSleepDate } from '../utils/sleepMath';
import type { SleepSession } from '../types/sleep';
import type { NavTab } from '../components/BottomNav';

interface TrackerViewProps {
  onOpenWakeModal: () => void;
  onOpenManualEntry: () => void;
  onSelectSession: (session: SleepSession) => void;
  onSwitchTab?: (tab: NavTab) => void;
}

export const TrackerView: React.FC<TrackerViewProps> = ({
  onOpenWakeModal,
  onOpenManualEntry,
  onSelectSession,
  onSwitchTab
}) => {
  const { activeSleep, startSleep, cancelActiveSleep, resumeSession, sessions, settings } = useSleep();
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Live stopwatch tick when sleeping
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;

    if (activeSleep.isSleeping && activeSleep.startTime) {
      const startMs = new Date(activeSleep.startTime).getTime();
      const updateElapsed = () => {
        const diff = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
        setElapsedSeconds(diff);
      };

      updateElapsed();
      interval = setInterval(updateElapsed, 1000);
    } else {
      setElapsedSeconds(0);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeSleep]);

  const formatStopwatch = (totalSecs: number) => {
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const latestSession = sessions[0];
  const recentThreeSessions = sessions.slice(0, 3);

  return (
    <div className="tracker-view">
      {/* Pill Search / Goal Status Bar (matching reference search bar) */}
      <div className="search-pill-bar">
        <Sparkles size={16} className="search-sparkle-icon" />
        <span className="search-pill-text">sleep target: {settings.targetHours} hours tonight ✨</span>
      </div>

      {/* Main Sleep Hero Area */}
      {activeSleep.isSleeping ? (
        <div className="active-sleep-banner">
          <div className="live-status-pill">
            <span className="live-dot"></span>
            <span>sleeping now</span>
          </div>

          <div className="live-stopwatch-display mono">
            {formatStopwatch(elapsedSeconds)}
          </div>

          <p className="bedtime-started-note">
            bedtime started at {formatIsoTime(activeSleep.startTime!).toLowerCase()}
          </p>

          <button
            className="btn-primary wake-action-pill-btn"
            onClick={onOpenWakeModal}
          >
            <Sun size={20} className="sun-icon-btn" />
            <span>wake up &bull; i'm awake!</span>
          </button>

          <button
            className="cancel-link"
            onClick={() => {
              if (window.confirm('cancel this sleep session without saving?')) {
                cancelActiveSleep();
              }
            }}
          >
            cancel session
          </button>
        </div>
      ) : (
        <div className="hero-sleep-cta-box">
          <div className="hero-cta-content">
            <div className="hero-text-wrap">
              <h2 className="hero-title">time to sleep</h2>
              <p className="hero-sub">tap when tucked in bed</p>
            </div>
            <button
              className="btn-primary main-start-btn"
              onClick={startSleep}
            >
              <Moon size={18} />
              <span>start sleep</span>
            </button>
          </div>
        </div>
      )}

      {/* 2x2 Grid of Pastel Cards (exact styling from reference image!) */}
      <div className="categories-header-row">
        <h3 className="section-title">sleep highlights</h3>
        <button
          className="see-all-btn"
          onClick={() => onSwitchTab && onSwitchTab('calendar')}
        >
          see all
        </button>
      </div>

      <div className="pastel-cards-grid">
        {/* Card 1: Last Night (Pastel Mint) */}
        <div
          className="pastel-card card-mint"
          onClick={() => latestSession && onSelectSession(latestSession)}
        >
          <div className="card-badge-row">
            <span className="card-tag">last night</span>
            <span className="card-star">✨</span>
          </div>
          <div className="card-illustration-wrap">
            <span className="illustration-emoji">😴</span>
          </div>
          <div className="card-info">
            <h4 className="card-headline mono">
              {latestSession ? formatDuration(latestSession.durationMinutes) : 'no sleep'}
            </h4>
            <span className="card-subtext">
              {latestSession ? `${formatIsoTime(latestSession.startTime).toLowerCase()} → ${formatIsoTime(latestSession.endTime).toLowerCase()}` : 'tap to log'}
            </span>
          </div>
        </div>

        {/* Card 2: 7-Day Average (Pastel Butter/Yellow) */}
        <div
          className="pastel-card card-butter"
          onClick={() => onSwitchTab && onSwitchTab('analytics')}
        >
          <div className="card-badge-row">
            <span className="card-tag">7d average</span>
            <span className="card-star">⭐</span>
          </div>
          <div className="card-illustration-wrap">
            <span className="illustration-emoji">🧸</span>
          </div>
          <div className="card-info">
            <h4 className="card-headline mono">
              {sessions.length > 0
                ? `${(sessions.slice(0, 7).reduce((a, b) => a + b.durationMinutes, 0) / (Math.min(7, sessions.length) * 60)).toFixed(1)} hrs`
                : '-- hrs'}
            </h4>
            <span className="card-subtext">{sessions.length > 0 ? 'daily average' : 'no logs yet'}</span>
          </div>
        </div>

        {/* Card 3: Log Past Sleep (Pastel Aqua) */}
        <div
          className="pastel-card card-aqua"
          onClick={onOpenManualEntry}
        >
          <div className="card-badge-row">
            <span className="card-tag">manual entry</span>
            <span className="card-star">📝</span>
          </div>
          <div className="card-illustration-wrap">
            <span className="illustration-emoji">🌙</span>
          </div>
          <div className="card-info">
            <h4 className="card-headline">log past sleep</h4>
            <span className="card-subtext">forgot to track?</span>
          </div>
        </div>

        {/* Card 4: Schedule Window (Pastel Sage) */}
        <div
          className="pastel-card card-sage"
          onClick={() => onSwitchTab && onSwitchTab('analytics')}
        >
          <div className="card-badge-row">
            <span className="card-tag">bedtime</span>
            <span className="card-star">⏰</span>
          </div>
          <div className="card-illustration-wrap">
            <span className="illustration-emoji">☕</span>
          </div>
          <div className="card-info">
            <h4 className="card-headline mono">
              {sessions.length > 0 ? `${formatIsoTime(sessions[0].startTime).toLowerCase()}` : `${settings.idealBedtime}`}
            </h4>
            <span className="card-subtext">{sessions.length > 0 ? 'recent bedtime' : 'target bedtime'}</span>
          </div>
        </div>
      </div>

      {/* Course Content style Sleep History list (matching reference right screen: 01, 02, 03) */}
      <div className="history-section-wrapper">
        <div className="history-header-row">
          <h3 className="section-title">recent nights</h3>
          <span className="history-subtitle">{sessions.length} logged</span>
        </div>

        <div className="course-content-list">
          {recentThreeSessions.length === 0 ? (
            <div className="empty-nights-card">
              <span className="empty-nights-emoji">🌙</span>
              <p className="empty-nights-title">no sleep logs recorded yet</p>
              <span className="empty-nights-desc">tap "start sleep" tonight or "log past sleep" to begin your journey!</span>
            </div>
          ) : (
            recentThreeSessions.map((session, idx) => {
              const numStr = (idx + 1).toString().padStart(2, '0');
              return (
                <div
                  key={session.id}
                  className="history-list-item"
                  onClick={() => onSelectSession(session)}
                >
                  <div className="item-number-circle mono">{numStr}</div>
                  <div className="item-details-col">
                    <h4 className="item-title">{formatSleepDate(session.startTime)}</h4>
                    <p className="item-meta">
                      {formatIsoTime(session.startTime)} &ndash; {formatIsoTime(session.endTime)} &bull;{' '}
                      <strong>{formatDuration(session.durationMinutes)}</strong>
                    </p>
                  </div>
                  <button
                    className="item-play-btn"
                    title="Continue this sleep session"
                    aria-label="Continue sleep session"
                    onClick={(e) => {
                      e.stopPropagation();
                      resumeSession(session);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    <Play size={13} fill="currentColor" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <style>{`
        .tracker-view {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
          padding: 1rem 1.25rem 2rem;
        }

        /* Search / Goal Pill Bar */
        .search-pill-bar {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          background: #F4FAF8;
          border: 1.5px solid var(--border-medium);
          padding: 0.65rem 1.1rem;
          border-radius: var(--radius-full);
          box-shadow: inset 0 1px 3px rgba(21, 69, 64, 0.04);
        }

        .search-sparkle-icon {
          color: var(--accent-primary);
        }

        .search-pill-text {
          font-size: 0.85rem;
          font-weight: 700;
          color: var(--text-secondary);
        }

        /* Hero Sleep CTA Box */
        .hero-sleep-cta-box {
          background: linear-gradient(135deg, #E6F7F3 0%, #D2EFE9 100%);
          border: 2px solid #BEE6DE;
          border-radius: var(--radius-lg);
          padding: 1.25rem 1.4rem;
          box-shadow: var(--shadow-soft);
        }

        .hero-cta-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
        }

        .hero-title {
          font-size: 1.35rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .hero-sub {
          font-size: 0.8rem;
          color: var(--text-secondary);
          font-weight: 600;
        }

        .main-start-btn {
          padding: 0.8rem 1.4rem;
          font-size: 0.88rem;
          white-space: nowrap;
          animation: cutePulse 2.5s infinite;
        }

        /* Active Sleep Banner */
        .active-sleep-banner {
          background: #FFF9E6;
          border: 2px solid #FCE6AC;
          border-radius: var(--radius-lg);
          padding: 1.4rem;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 0.75rem;
          box-shadow: var(--shadow-soft);
        }

        .live-status-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.25rem 0.75rem;
          background: #FEF3C7;
          border: 1px solid #FDE68A;
          border-radius: var(--radius-full);
          color: #B45309;
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.05em;
        }

        .live-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #F59E0B;
          box-shadow: 0 0 8px #F59E0B;
        }

        .live-stopwatch-display {
          font-size: 2.35rem;
          font-weight: 800;
          color: #92400E;
          letter-spacing: -0.02em;
        }

        .bedtime-started-note {
          font-size: 0.82rem;
          color: #78350F;
          font-weight: 600;
          margin-top: -0.35rem;
        }

        .wake-action-pill-btn {
          width: 100%;
          padding: 0.85rem;
          background: #EA580C;
          box-shadow: 0 6px 18px rgba(234, 88, 12, 0.35);
        }

        .wake-action-pill-btn:hover {
          background: #C2410C;
        }

        .sun-icon-btn {
          color: #FEF08A;
        }

        .cancel-link {
          background: transparent;
          color: #9CA3AF;
          font-size: 0.76rem;
          font-weight: 600;
          text-decoration: underline;
        }

        .cancel-link:hover {
          color: #EF4444;
        }

        /* Categories Section Header */
        .categories-header-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 0.25rem;
        }

        .section-title {
          font-size: 1.15rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .see-all-btn {
          background: transparent;
          color: var(--accent-primary);
          font-size: 0.82rem;
          font-weight: 700;
        }

        /* 2x2 Grid of Pastel Cards */
        .pastel-cards-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.85rem;
        }

        .pastel-card {
          border-radius: var(--radius-lg);
          padding: 1rem 0.9rem;
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
          cursor: pointer;
          transition: all var(--transition-fast);
          box-shadow: var(--shadow-soft);
        }

        .pastel-card:hover {
          transform: translateY(-3px);
          box-shadow: var(--shadow-card);
        }

        .card-mint {
          background: var(--card-mint);
          border: 1.5px solid var(--card-mint-border);
        }

        .card-butter {
          background: var(--card-butter);
          border: 1.5px solid var(--card-butter-border);
        }

        .card-aqua {
          background: var(--card-aqua);
          border: 1.5px solid var(--card-aqua-border);
        }

        .card-sage {
          background: var(--card-sage);
          border: 1.5px solid var(--card-sage-border);
        }

        .card-badge-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .card-tag {
          font-size: 0.72rem;
          font-weight: 700;
          color: var(--text-secondary);
        }

        .card-star {
          font-size: 0.85rem;
        }

        .card-illustration-wrap {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 48px;
        }

        .illustration-emoji {
          font-size: 2.2rem;
          filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.06));
        }

        .card-info {
          display: flex;
          flex-direction: column;
          gap: 0.1rem;
        }

        .card-headline {
          font-size: 1.05rem;
          font-weight: 700;
          color: var(--text-primary);
          line-height: 1.2;
        }

        .card-subtext {
          font-size: 0.72rem;
          color: var(--text-secondary);
          font-weight: 600;
        }

        /* Course Content Style Numbered List (matching reference image) */
        .history-section-wrapper {
          background: #FFFDF7;
          border: 2px solid #F6EED8;
          border-radius: var(--radius-lg);
          padding: 1.2rem;
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
          margin-top: 0.35rem;
        }

        .history-header-row {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
        }

        .history-subtitle {
          font-size: 0.75rem;
          color: var(--text-muted);
          font-weight: 700;
        }

        .course-content-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .empty-nights-card {
          background: #FFFFFF;
          border: 2px dashed #E2D9C2;
          border-radius: var(--radius-md);
          padding: 1.6rem 1rem;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.3rem;
        }

        .empty-nights-emoji {
          font-size: 1.8rem;
          margin-bottom: 0.15rem;
        }

        .empty-nights-title {
          font-size: 0.92rem;
          font-weight: 800;
          color: var(--text-primary);
        }

        .empty-nights-desc {
          font-size: 0.75rem;
          color: var(--text-secondary);
          max-width: 250px;
          line-height: 1.35;
        }

        .history-list-item {
          display: flex;
          align-items: center;
          gap: 0.85rem;
          background: #FFFFFF;
          border: 1.5px solid #F0E8D2;
          border-radius: var(--radius-md);
          padding: 0.75rem 0.9rem;
          cursor: pointer;
          transition: all var(--transition-fast);
        }

        .history-list-item:hover {
          border-color: var(--accent-primary);
          transform: translateX(2px);
        }

        .item-number-circle {
          font-size: 1.25rem;
          font-weight: 800;
          color: #1A4641;
          letter-spacing: -0.03em;
          min-width: 32px;
        }

        .item-details-col {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 0.15rem;
        }

        .item-title {
          font-size: 0.88rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .item-meta {
          font-size: 0.75rem;
          color: var(--text-secondary);
        }

        .item-meta strong {
          color: var(--accent-primary);
        }

        .item-play-btn {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: var(--card-mint);
          color: var(--accent-primary);
          border: 1.5px solid var(--card-mint-border);
          display: flex;
          align-items: center;
          justify-content: center;
          padding-left: 2px;
        }

        .history-list-item:hover .item-play-btn {
          background: var(--accent-primary);
          color: #FFFFFF;
        }
      `}</style>
    </div>
  );
};
