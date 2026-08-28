import React from 'react';
import { Moon, Calendar, TrendingUp, User } from 'lucide-react';
import { useSleep } from '../context/SleepContext';

export type NavTab = 'track' | 'calendar' | 'analytics' | 'account';

interface BottomNavProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentTab, onSelectTab }) => {
  const { activeSleep, user } = useSleep();

  const tabs: { id: NavTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    {
      id: 'track',
      label: 'track',
      icon: <Moon size={20} className={activeSleep.isSleeping ? 'sleeping-icon-pulse' : ''} />,
      badge: activeSleep.isSleeping ? 'live' : undefined
    },
    {
      id: 'calendar',
      label: 'calendar',
      icon: <Calendar size={20} />
    },
    {
      id: 'analytics',
      label: 'trends',
      icon: <TrendingUp size={20} />
    },
    {
      id: 'account',
      label: 'user',
      icon: <User size={20} />,
      badge: user ? undefined : 'login'
    }
  ];

  return (
    <nav className="bottom-nav">
      <div className="bottom-nav-inner">
        {tabs.map(tab => {
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => onSelectTab(tab.id)}
              aria-label={tab.label}
            >
              <div className="nav-icon-container">
                {tab.icon}
                {tab.badge && <span className="nav-badge">{tab.badge}</span>}
              </div>
              <span className="nav-label">{tab.label}</span>
              {isActive && <div className="active-pill-dot"></div>}
            </button>
          );
        })}
      </div>

      <style>{`
        .bottom-nav {
          position: fixed;
          bottom: 0;
          left: 50%;
          transform: translateX(-50%);
          width: 100%;
          max-width: 440px;
          z-index: 40;
          padding: 0.4rem 1rem calc(0.4rem + env(safe-area-inset-bottom, 12px));
          pointer-events: none;
        }

        .bottom-nav-inner {
          pointer-events: auto;
          background: #FFFFFF;
          border: 2px solid #D5EDE8;
          border-radius: var(--radius-full);
          display: flex;
          align-items: center;
          justify-content: space-around;
          padding: 0.35rem 0.5rem;
          box-shadow: 0 8px 24px rgba(21, 69, 64, 0.1);
        }

        .nav-item {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.15rem;
          padding: 0.4rem 0.2rem;
          background: transparent;
          color: #6B9690;
          border-radius: var(--radius-full);
          position: relative;
          transition: all var(--transition-fast);
        }

        .nav-item:hover {
          color: var(--accent-primary);
        }

        .nav-item.active {
          color: var(--accent-primary);
        }

        .nav-icon-container {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 24px;
        }

        .nav-badge {
          position: absolute;
          top: -3px;
          right: -8px;
          font-size: 0.58rem;
          font-weight: 700;
          padding: 1px 5px;
          border-radius: 99px;
          background: #F472B6;
          color: #FFFFFF;
          letter-spacing: 0.02em;
        }

        .sleeping-icon-pulse {
          color: #F59E0B;
          filter: drop-shadow(0 0 6px rgba(245, 158, 11, 0.4));
          animation: floatBob 2s infinite ease-in-out;
        }

        .active-pill-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: var(--accent-primary);
          margin-top: 1px;
        }

        .nav-label {
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.01em;
        }
      `}</style>
    </nav>
  );
};
