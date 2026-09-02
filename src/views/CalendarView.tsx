import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Clock, Moon, Calendar as CalendarIcon } from 'lucide-react';
import { useSleep } from '../context/SleepContext';
import type { SleepSession } from '../types/sleep';
import { formatDuration, formatIsoTime, getIsoDateKey, getSleepSessionDateKey } from '../utils/sleepMath';

interface CalendarViewProps {
  onSelectSession: (session: SleepSession) => void;
  onOpenManualEntryForDate: (dateStr: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  onSelectSession,
  onOpenManualEntryForDate
}) => {
  const { sessions, settings } = useSleep();
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedDayKey, setSelectedDayKey] = useState<string>(getIsoDateKey(new Date().toISOString()));

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDayKey(getIsoDateKey(today.toISOString()));
  };

  // Map sessions by date (sessions started after 8:00 PM accumulate to the next day)
  const sessionsByDate: Record<string, SleepSession[]> = {};
  for (const s of sessions) {
    const key = getSleepSessionDateKey(s.startTime);
    if (!sessionsByDate[key]) {
      sessionsByDate[key] = [];
    }
    sessionsByDate[key].push(s);
  }

  // Generate calendar grid
  const firstDayOfMonth = new Date(year, month, 1);
  const startDayOfWeek = firstDayOfMonth.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const prevMonthDaysCount = new Date(year, month, 0).getDate();

  // Grid cells
  const gridCells: {
    dayNumber: number;
    dateKey: string;
    isCurrentMonth: boolean;
    sessions: SleepSession[];
    totalMinutes: number;
  }[] = [];

  // Previous month trailing days
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const dNum = prevMonthDaysCount - i;
    const d = new Date(year, month - 1, dNum);
    const dateKey = getIsoDateKey(d.toISOString());
    const daySessions = sessionsByDate[dateKey] || [];
    const totalMinutes = daySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    gridCells.push({
      dayNumber: dNum,
      dateKey,
      isCurrentMonth: false,
      sessions: daySessions,
      totalMinutes
    });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month, d);
    const dateKey = getIsoDateKey(dateObj.toISOString());
    const daySessions = sessionsByDate[dateKey] || [];
    const totalMinutes = daySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    gridCells.push({
      dayNumber: d,
      dateKey,
      isCurrentMonth: true,
      sessions: daySessions,
      totalMinutes
    });
  }

  // Next month leading days to complete full grid weeks
  const totalCells = Math.ceil(gridCells.length / 7) * 7;
  let nextMonthDay = 1;
  while (gridCells.length < totalCells) {
    const d = new Date(year, month + 1, nextMonthDay);
    const dateKey = getIsoDateKey(d.toISOString());
    const daySessions = sessionsByDate[dateKey] || [];
    const totalMinutes = daySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    gridCells.push({
      dayNumber: nextMonthDay,
      dateKey,
      isCurrentMonth: false,
      sessions: daySessions,
      totalMinutes
    });
    nextMonthDay++;
  }

  // Duration color helper
  const getDurationColorClass = (minutes: number) => {
    if (minutes === 0) return '';
    const hours = minutes / 60;
    if (hours >= settings.targetHours) return 'sleep-optimal'; // Emerald / Indigo
    if (hours >= 6.5) return 'sleep-good';                    // Cyan / Light Blue
    if (hours >= 5.0) return 'sleep-fair';                    // Amber
    return 'sleep-short';                                     // Rose
  };

  const selectedSessions = sessionsByDate[selectedDayKey] || [];
  const selectedDayTotalMinutes = selectedSessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  const monthNames = [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december'
  ];

  return (
    <div className="calendar-view">
      <div className="view-header">
        <div>
          <h2 className="view-title">sleep calendar</h2>
          <span className="view-subtitle">track your daily sleep</span>
        </div>
        <button className="btn-secondary today-btn" onClick={handleToday}>
          today
        </button>
      </div>

      {/* Month Navigation */}
      <div className="month-nav-bar">
        <button className="btn-icon nav-arrow" onClick={handlePrevMonth} aria-label="previous month">
          <ChevronLeft size={18} />
        </button>

        <span className="current-month-label">
          {monthNames[month]} {year}
        </span>

        <button className="btn-icon nav-arrow" onClick={handleNextMonth} aria-label="next month">
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Calendar Grid Card */}
      <div className="calendar-card">
        {/* Days of Week Header */}
        <div className="calendar-weekdays-row">
          {['s', 'm', 't', 'w', 't', 'f', 's'].map((day, idx) => (
            <div key={idx} className="weekday-header">
              {day}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="calendar-days-grid">
          {gridCells.map((cell, idx) => {
            const isSelected = cell.dateKey === selectedDayKey;
            const hasSleep = cell.totalMinutes > 0;
            const colorClass = getDurationColorClass(cell.totalMinutes);

            return (
              <div
                key={idx}
                className={`calendar-cell ${cell.isCurrentMonth ? 'current-month' : 'other-month'} ${isSelected ? 'selected' : ''}`}
                onClick={() => setSelectedDayKey(cell.dateKey)}
              >
                <span className="cell-day-num">{cell.dayNumber}</span>
                
                {hasSleep ? (
                  <div className={`duration-pill-badge ${colorClass}`}>
                    <span>{(cell.totalMinutes / 60).toFixed(1)}h</span>
                  </div>
                ) : (
                  <div className="empty-sleep-indicator"></div>
                )}
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="calendar-legend">
          <div className="legend-item">
            <span className="legend-dot sleep-optimal"></span>
            <span>&ge;{settings.targetHours}h goal</span>
          </div>
          <div className="legend-item">
            <span className="legend-dot sleep-good"></span>
            <span>6.5 - {settings.targetHours}h</span>
          </div>
          <div className="legend-item">
            <span className="legend-dot sleep-fair"></span>
            <span>5 - 6.5h</span>
          </div>
          <div className="legend-item">
            <span className="legend-dot sleep-short"></span>
            <span>&lt;5h</span>
          </div>
        </div>
      </div>

      {/* Selected Day Sleep Detail Card */}
      <div className="selected-day-card">
        <div className="selected-day-header">
          <div className="selected-date-info">
            <CalendarIcon size={16} className="cal-icon" />
            <span className="selected-date-text">
              {new Date(`${selectedDayKey}T12:00:00`).toLocaleDateString([], {
                weekday: 'long',
                month: 'short',
                day: 'numeric'
              }).toLowerCase()}
            </span>
          </div>

          {selectedSessions.length > 0 ? (
            <span className="selected-total mono">
              total: <strong>{formatDuration(selectedDayTotalMinutes)}</strong>
            </span>
          ) : (
            <button
              className="btn-secondary add-day-btn"
              onClick={() => {
                const prevDate = new Date(`${selectedDayKey}T12:00:00`);
                prevDate.setDate(prevDate.getDate() - 1);
                const nightOfDate = getIsoDateKey(prevDate.toISOString());
                onOpenManualEntryForDate(nightOfDate);
              }}
            >
              <Plus size={14} />
              <span>log sleep</span>
            </button>
          )}
        </div>

        {selectedSessions.length > 0 ? (
          <div className="day-sessions-list">
            {selectedSessions.map(session => (
              <div
                key={session.id}
                className="day-session-item"
                onClick={() => onSelectSession(session)}
              >
                <div className="session-item-left">
                  <div className="session-time-block">
                    <Clock size={13} className="clock-muted" />
                    <span>
                      {formatIsoTime(session.startTime).toLowerCase()} – {formatIsoTime(session.endTime).toLowerCase()}
                    </span>
                  </div>
                  {session.notes && <p className="session-note-preview">{session.notes}</p>}
                </div>

                <div className="session-item-right">
                  <span className="session-duration-tag mono">
                    {formatDuration(session.durationMinutes)}
                  </span>
                  <span className="session-quality-star">
                    {session.quality === 5 ? '⚡ 5/5' :
                     session.quality === 4 ? '😊 4/5' :
                     session.quality === 3 ? '😐 3/5' :
                     session.quality === 2 ? '🥱 2/5' : '😫 1/5'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="no-sleep-placeholder">
            <Moon size={20} className="moon-muted" />
            <p>no sleep recorded for this date.</p>
          </div>
        )}
      </div>

      <style>{`
        .calendar-view {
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
          font-weight: 800;
          color: #FFFFFF;
          letter-spacing: -0.02em;
        }

        .view-subtitle {
          font-size: 0.8rem;
          color: var(--text-secondary);
        }

        .today-btn {
          font-size: 0.8rem;
          padding: 0.4rem 0.85rem;
        }

        .month-nav-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 0.5rem;
        }

        .nav-arrow {
          width: 36px;
          height: 36px;
        }

        .current-month-label {
          font-family: var(--font-heading);
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .calendar-card {
          background: #FFFFFF;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-lg);
          padding: 1rem;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          box-shadow: var(--shadow-soft);
        }

        .calendar-weekdays-row {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          text-align: center;
          font-size: 0.8rem;
          font-weight: 700;
          color: var(--text-muted);
          padding-bottom: 0.35rem;
          border-bottom: 1px solid var(--border-subtle);
        }

        .weekday-header {
          padding: 0.25rem 0;
        }

        .calendar-days-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 4px;
        }

        .calendar-cell {
          min-height: 56px;
          border-radius: var(--radius-sm);
          padding: 4px 2px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-start;
          gap: 3px;
          cursor: pointer;
          border: 1.5px solid transparent;
          transition: all var(--transition-fast);
        }

        .calendar-cell:hover {
          background: var(--card-mint);
        }

        .calendar-cell.current-month {
          color: var(--text-primary);
        }

        .calendar-cell.other-month {
          opacity: 0.25;
        }

        .calendar-cell.selected {
          background: var(--card-mint);
          border-color: var(--accent-primary);
          box-shadow: 0 0 10px rgba(41, 163, 150, 0.2);
        }

        .cell-day-num {
          font-size: 0.78rem;
          font-weight: 700;
          line-height: 1;
        }

        .duration-pill-badge {
          font-size: 0.68rem;
          font-weight: 700;
          padding: 2px 4px;
          border-radius: var(--radius-xs);
          width: 90%;
          text-align: center;
          letter-spacing: -0.02em;
        }

        .duration-pill-badge.sleep-optimal {
          background: #D1FAE5;
          color: #065F46;
          border: 1px solid #A7F3D0;
        }

        .duration-pill-badge.sleep-good {
          background: #E0F2FE;
          color: #0369A1;
          border: 1px solid #BAE6FD;
        }

        .duration-pill-badge.sleep-fair {
          background: #FEF3C7;
          color: #92400E;
          border: 1px solid #FDE68A;
        }

        .duration-pill-badge.sleep-short {
          background: #FFE4E6;
          color: #9F1239;
          border: 1px solid #FECDD3;
        }

        .empty-sleep-indicator {
          width: 4px;
          height: 4px;
          border-radius: 50%;
          background: #E2ECE9;
          margin-top: 4px;
        }

        .calendar-legend {
          display: flex;
          align-items: center;
          justify-content: space-around;
          padding-top: 0.6rem;
          border-top: 1px solid var(--border-subtle);
          font-size: 0.72rem;
          color: var(--text-muted);
          font-weight: 600;
        }

        .legend-item {
          display: flex;
          align-items: center;
          gap: 0.3rem;
        }

        .legend-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }

        .legend-dot.sleep-optimal { background: #10B981; }
        .legend-dot.sleep-good { background: #0284C7; }
        .legend-dot.sleep-fair { background: #F59E0B; }
        .legend-dot.sleep-short { background: #F43F5E; }

        /* Selected Day Card */
        .selected-day-card {
          background: #FFFDF8;
          border: 2px solid #F3EBD6;
          border-radius: var(--radius-lg);
          padding: 1.1rem;
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
          box-shadow: var(--shadow-soft);
        }

        .selected-day-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .selected-date-info {
          display: flex;
          align-items: center;
          gap: 0.45rem;
        }

        .cal-icon {
          color: var(--accent-primary);
        }

        .selected-date-text {
          font-size: 0.95rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .selected-total {
          font-size: 0.82rem;
          color: var(--text-secondary);
        }

        .selected-total strong {
          color: var(--accent-primary);
        }

        .add-day-btn {
          font-size: 0.75rem;
          padding: 0.35rem 0.65rem;
        }

        .day-sessions-list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .day-session-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: #FFFFFF;
          border: 1.5px solid #EAE0C7;
          border-radius: var(--radius-md);
          padding: 0.75rem 0.85rem;
          cursor: pointer;
          transition: all var(--transition-fast);
        }

        .day-session-item:hover {
          border-color: var(--accent-primary);
          transform: translateX(2px);
        }

        .session-item-left {
          display: flex;
          flex-direction: column;
          gap: 0.15rem;
        }

        .session-time-block {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          font-size: 0.85rem;
          color: var(--text-primary);
          font-weight: 700;
        }

        .clock-muted {
          color: var(--text-muted);
        }

        .session-note-preview {
          font-size: 0.75rem;
          color: var(--text-secondary);
          max-width: 230px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .session-item-right {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 0.15rem;
        }

        .session-duration-tag {
          font-size: 0.95rem;
          font-weight: 800;
          color: var(--accent-primary);
        }

        .session-quality-star {
          font-size: 0.72rem;
          color: var(--text-muted);
          font-weight: 700;
        }

        .no-sleep-placeholder {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          padding: 0.8rem 0;
          color: var(--text-muted);
          font-size: 0.85rem;
          justify-content: center;
          font-weight: 600;
        }

        .moon-muted {
          color: var(--text-muted);
        }
      `}</style>
    </div>
  );
};
