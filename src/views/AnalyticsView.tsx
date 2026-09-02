import React, { useState } from 'react';
import { Clock, Award, Compass, AlertCircle } from 'lucide-react';
import { useSleep } from '../context/SleepContext';
import type { AnalyticsTimeframe } from '../types/sleep';
import {
  computeSleepStats,
  filterSessionsByTimeframe,
  formatDuration,
  formatIsoTime,
  getSleepSessionDate,
  formatSleepDate
} from '../utils/sleepMath';

export const AnalyticsView: React.FC = () => {
  const { sessions, settings } = useSleep();
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('30d');
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);

  const filteredSessions = filterSessionsByTimeframe(sessions, timeframe);
  const stats = computeSleepStats(filteredSessions, settings.targetHours);

  // Timeframe pills
  const timeframes: { id: AnalyticsTimeframe; label: string }[] = [
    { id: '7d', label: '7 days' },
    { id: '30d', label: '30 days' },
    { id: '6m', label: '6 months' },
    { id: 'all', label: 'all time' }
  ];

  // Helper for 24h Horizon Bar
  // Bedtime & Wake times in 24h cycle
  // Let timeline run from 8:00 PM (20:00 = 1200 mins) to 12:00 PM next day (12:00 = 720 mins + 1440 = 2160 mins)
  // Total span = 16 hours (960 minutes)
  const timelineStartMinutes = 1200; // 8:00 PM
  const timelineTotalMinutes = 960;  // 16 hours span (8pm to 12pm)

  const normalizeMinutes = (m: number) => {
    // If minutes are between 0 and 720 (midnight to noon), add 1440
    return m < 720 ? m + 1440 : m;
  };

  const bedNorm = normalizeMinutes(stats.averageBedtimeMinutes);
  const wakeNorm = normalizeMinutes(stats.averageWakeTimeMinutes);

  const bedPercent = Math.max(0, Math.min(100, ((bedNorm - timelineStartMinutes) / timelineTotalMinutes) * 100));
  const wakePercent = Math.max(0, Math.min(100, ((wakeNorm - timelineStartMinutes) / timelineTotalMinutes) * 100));
  const widthPercent = Math.max(5, wakePercent - bedPercent);

  // SVG Bar chart data (take up to 14 latest sessions for clean rendering on mobile)
  const chartSessions = filteredSessions.slice(-14);
  const maxHours = Math.max(10, ...chartSessions.map(s => s.durationMinutes / 60));

  return (
    <div className="analytics-view">
      <div className="view-header">
        <div>
          <h2 className="view-title">sleep analytics</h2>
          <span className="view-subtitle">history, averages & schedule habits</span>
        </div>
      </div>

      {/* Timeframe Selector Pills (Requirement 3: 7 days, 30 days, 6 months) */}
      <div className="timeframe-selector">
        {timeframes.map(tf => (
          <button
            key={tf.id}
            className={`tf-pill-btn ${timeframe === tf.id ? 'active' : ''}`}
            onClick={() => {
              setTimeframe(tf.id);
              setHoveredBarIndex(null);
            }}
          >
            {tf.label}
          </button>
        ))}
      </div>

      {filteredSessions.length === 0 ? (
        <div className="empty-analytics">
          <AlertCircle size={28} className="empty-icon" />
          <h3>no sleep recorded in this period</h3>
          <p>switch to another timeframe or log new sleep sessions to view your trends.</p>
        </div>
      ) : (
        <>
          {/* Hero Metrics Row */}
          <div className="metrics-grid">
            {/* Metric 1: Average Sleep Duration per Day */}
            <div className="metric-card">
              <div className="metric-header">
                <span className="metric-label">average sleep</span>
                <Clock size={16} className="metric-icon teal" />
              </div>
              <div className="metric-value-row">
                <span className="metric-number mono">
                  {formatDuration(stats.averageDurationMinutes)}
                </span>
                <span className="metric-sub-unit">/ night</span>
              </div>
              <div className="metric-footer">
                {stats.averageDurationMinutes >= settings.targetHours * 60 ? (
                  <span className="delta-badge positive">
                    +{(stats.averageDurationMinutes / 60 - settings.targetHours).toFixed(1)}h vs {settings.targetHours}h goal
                  </span>
                ) : (
                  <span className="delta-badge warning">
                    -{(settings.targetHours - stats.averageDurationMinutes / 60).toFixed(1)}h under goal
                  </span>
                )}
              </div>
            </div>

            {/* Metric 2: Consistency Score */}
            <div className="metric-card">
              <div className="metric-header">
                <span className="metric-label">circadian regularity</span>
                <Compass size={16} className="metric-icon cyan" />
              </div>
              <div className="metric-value-row">
                <span className="metric-number mono">{stats.consistencyScore}%</span>
                <span className="metric-sub-unit">regular</span>
              </div>
              <div className="metric-footer">
                <span className="consistency-text">
                  variability: ±{stats.bedtimeVariabilityMinutes}m
                </span>
              </div>
            </div>
          </div>

          {/* Metric 3: Typical Sleep Schedule Window (Requirement 4) */}
          <div className="schedule-window-card">
            <div className="schedule-header">
              <div>
                <span className="section-small-label">typical sleep schedule</span>
                <h3 className="schedule-hours-title mono">
                  {stats.formattedBedtime.toLowerCase()} <span className="arrow-sep">→</span> {stats.formattedWakeTime.toLowerCase()}
                </h3>
              </div>
              <div className="schedule-avg-duration mono">
                {formatDuration(stats.averageDurationMinutes)}
              </div>
            </div>

            <p className="schedule-desc">
              on average over this period, you went to sleep around <strong>{stats.formattedBedtime.toLowerCase()}</strong> and woke up around <strong>{stats.formattedWakeTime.toLowerCase()}</strong>.
            </p>

            {/* 24h Horizon Visual Range Bar */}
            <div className="horizon-container">
              <div className="horizon-bar">
                {/* Highlighted sleep interval */}
                <div
                  className="horizon-sleep-range"
                  style={{
                    left: `${bedPercent}%`,
                    width: `${widthPercent}%`
                  }}
                >
                  <span className="marker-label bed-marker">{stats.formattedBedtime.toLowerCase()}</span>
                  <span className="marker-label wake-marker">{stats.formattedWakeTime.toLowerCase()}</span>
                </div>
              </div>

              {/* Timeline Axis Labels */}
              <div className="horizon-axis-labels">
                <span>8 pm</span>
                <span>11 pm</span>
                <span>2 am</span>
                <span>5 am</span>
                <span>8 am</span>
                <span>11 am</span>
              </div>
            </div>
          </div>

          {/* Daily Sleep Duration Bar Chart (Requirement 3 visualization) */}
          <div className="chart-card">
            <div className="chart-card-header">
              <div>
                <span className="section-small-label">daily sleep duration</span>
                <h3 className="chart-title">nightly sleep vs goal</h3>
              </div>
              <div className="goal-indicator">
                <span className="goal-dash-sample"></span>
                <span>{settings.targetHours}h target</span>
              </div>
            </div>

            {/* Interactive SVG Bar Chart */}
            <div className="chart-svg-container">
              <svg
                viewBox="0 0 400 180"
                className="sleep-bar-chart"
                preserveAspectRatio="none"
              >
                {/* Horizontal grid lines */}
                {[4, 6, 8, 10].map(h => {
                  const y = 150 - (h / maxHours) * 130;
                  return (
                    <g key={h}>
                      <line
                        x1="30"
                        y1={y}
                        x2="390"
                        y2={y}
                        strokeDasharray={h === settings.targetHours ? '4 3' : 'none'}
                        strokeWidth={h === settings.targetHours ? '1.5' : '1'}
                        stroke={h === settings.targetHours ? '#9EC1E6' : 'rgba(158, 193, 230, 0.18)'}
                      />
                      <text
                        x="22"
                        y={y + 3}
                        fill="var(--text-muted, #7E97B8)"
                        fontSize="9"
                        textAnchor="end"
                      >
                        {h}h
                      </text>
                    </g>
                  );
                })}

                {/* Bars */}
                {chartSessions.map((session, i) => {
                  const count = chartSessions.length;
                  const availableWidth = 350;
                  const slotWidth = availableWidth / count;
                  const barWidth = Math.min(20, Math.max(10, slotWidth - 6));
                  const x = 35 + i * slotWidth + (slotWidth - barWidth) / 2;

                  const hours = session.durationMinutes / 60;
                  const barHeight = Math.max(4, (hours / maxHours) * 130);
                  const y = 150 - barHeight;

                  const isGoal = hours >= settings.targetHours;
                  const isHovered = hoveredBarIndex === i;

                  return (
                    <g
                      key={session.id}
                      className="chart-bar-group"
                      onMouseEnter={() => setHoveredBarIndex(i)}
                      onClick={() => setHoveredBarIndex(i)}
                    >
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={barHeight}
                        rx="4"
                        fill={
                          isHovered
                            ? '#E5C9D7'
                            : isGoal
                            ? 'url(#optimalBarGrad)'
                            : 'url(#regularBarGrad)'
                        }
                        opacity={isHovered ? 1 : 0.9}
                        style={{ cursor: 'pointer', transition: 'all 150ms ease' }}
                      />

                      {/* Day Label on X Axis */}
                      <text
                        x={x + barWidth / 2}
                        y="166"
                        fill={isHovered ? '#FFFFFF' : 'var(--text-secondary, #B8CCE2)'}
                        fontSize="8.5"
                        textAnchor="middle"
                        fontWeight={isHovered ? '700' : '500'}
                      >
                        {getSleepSessionDate(session.startTime).getDate()}
                      </text>
                    </g>
                  );
                })}

                {/* Gradients matching palette */}
                <defs>
                  <linearGradient id="optimalBarGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#9EC1E6" />
                    <stop offset="100%" stopColor="#6C97C9" />
                  </linearGradient>
                  <linearGradient id="regularBarGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#C48CB3" />
                    <stop offset="100%" stopColor="#9C628A" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            {/* Hovered bar detail popover */}
            {hoveredBarIndex !== null && chartSessions[hoveredBarIndex] && (
              <div className="bar-detail-tooltip">
                <span className="tooltip-date">
                  {formatSleepDate(chartSessions[hoveredBarIndex].startTime)}:
                </span>
                <span className="tooltip-duration mono">
                  {formatDuration(chartSessions[hoveredBarIndex].durationMinutes)}
                </span>
                <span className="tooltip-times">
                  ({formatIsoTime(chartSessions[hoveredBarIndex].startTime)} → {formatIsoTime(chartSessions[hoveredBarIndex].endTime)})
                </span>
              </div>
            )}
          </div>

          {/* Aggregate Stats Summary Card */}
          <div className="summary-card">
            <h4 className="summary-card-title">
              <Award size={16} className="award-icon" />
              <span>period highlights</span>
            </h4>

            <div className="summary-stats-row">
              <div className="sum-stat-item">
                <span className="sum-stat-val mono">{stats.totalSessions}</span>
                <span className="sum-stat-lbl">nights logged</span>
              </div>
              <div className="sum-stat-item">
                <span className="sum-stat-val mono">{stats.totalDurationHours}h</span>
                <span className="sum-stat-lbl">total sleep</span>
              </div>
              <div className="sum-stat-item">
                <span className="sum-stat-val mono">{stats.goalMetPercentage}%</span>
                <span className="sum-stat-lbl">goal hit rate</span>
              </div>
              <div className="sum-stat-item">
                <span className="sum-stat-val mono">{stats.qualityAverage}/5</span>
                <span className="sum-stat-lbl">avg quality</span>
              </div>
            </div>
          </div>
        </>
      )}

      <style>{`
        .analytics-view {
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

        /* Timeframe selector */
        .timeframe-selector {
          display: flex;
          background: #F4FAF8;
          border-radius: var(--radius-full);
          padding: 0.3rem;
          border: 1.5px solid var(--border-medium);
          gap: 0.25rem;
        }

        .tf-pill-btn {
          flex: 1;
          padding: 0.5rem 0.2rem;
          border-radius: var(--radius-full);
          font-size: 0.78rem;
          font-weight: 700;
          color: var(--text-secondary);
          background: transparent;
        }

        .tf-pill-btn.active {
          background: var(--accent-primary);
          color: #FFFFFF;
          box-shadow: 0 2px 8px rgba(41, 163, 150, 0.3);
        }

        /* Metrics grid */
        .metrics-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.75rem;
        }

        .metric-card {
          background: #FFFFFF;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-soft);
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
          padding: 1rem;
        }

        .metric-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .metric-label {
          font-size: 0.76rem;
          color: var(--text-secondary);
          font-weight: 700;
          letter-spacing: 0.01em;
        }

        .metric-icon.teal { color: var(--accent-primary); }
        .metric-icon.cyan { color: #0284C7; }

        .metric-value-row {
          display: flex;
          align-items: baseline;
          gap: 0.25rem;
        }

        .metric-number {
          font-size: 1.45rem;
          font-weight: 800;
          color: var(--text-primary);
        }

        .metric-sub-unit {
          font-size: 0.75rem;
          color: var(--text-muted);
          font-weight: 600;
        }

        .metric-footer {
          margin-top: 0.15rem;
        }

        .delta-badge {
          font-size: 0.72rem;
          font-weight: 700;
          padding: 2px 6px;
          border-radius: var(--radius-xs);
        }

        .delta-badge.positive {
          background: #D1FAE5;
          color: #065F46;
        }

        .delta-badge.warning {
          background: #FEF3C7;
          color: #92400E;
        }

        .consistency-text {
          font-size: 0.72rem;
          color: var(--text-secondary);
          font-weight: 600;
        }

        /* Schedule Window Card (Requirement 4) */
        .schedule-window-card {
          background: #FFFFFF;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-soft);
          padding: 1.15rem;
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
        }

        .schedule-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
        }

        .section-small-label {
          font-size: 0.72rem;
          color: var(--text-muted);
          font-weight: 700;
          letter-spacing: 0.02em;
        }

        .schedule-hours-title {
          font-size: 1.35rem;
          font-weight: 800;
          color: var(--text-primary);
          letter-spacing: -0.02em;
          margin-top: 0.15rem;
        }

        .arrow-sep {
          color: var(--accent-primary);
          font-size: 1.1rem;
        }

        .schedule-avg-duration {
          background: var(--card-mint);
          border: 1.5px solid var(--card-mint-border);
          color: var(--accent-primary);
          font-size: 0.82rem;
          font-weight: 800;
          padding: 0.3rem 0.65rem;
          border-radius: var(--radius-full);
        }

        .schedule-desc {
          font-size: 0.82rem;
          color: var(--text-secondary);
          line-height: 1.45;
        }

        .schedule-desc strong {
          color: var(--text-primary);
        }

        /* 24h Horizon Bar */
        .horizon-container {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
          margin-top: 0.35rem;
        }

        .horizon-bar {
          width: 100%;
          height: 38px;
          border-radius: var(--radius-md);
          background: #F2F8F6;
          border: 1.5px solid var(--border-medium);
          position: relative;
          overflow: visible;
        }

        .horizon-sleep-range {
          position: absolute;
          top: 0;
          bottom: 0;
          background: linear-gradient(90deg, #2DD4BF 0%, #0D9488 100%);
          border-radius: var(--radius-md);
          box-shadow: 0 4px 12px rgba(13, 148, 136, 0.25);
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 8px;
        }

        .marker-label {
          font-size: 0.65rem;
          font-weight: 800;
          color: #FFFFFF;
          white-space: nowrap;
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
        }

        .horizon-axis-labels {
          display: flex;
          justify-content: space-between;
          font-size: 0.68rem;
          color: var(--text-muted);
          padding: 0 4px;
          font-weight: 600;
        }

        /* Chart Card */
        .chart-card {
          background: #FFFFFF;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-soft);
          padding: 1.15rem;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .chart-card-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
        }

        .chart-title {
          font-size: 1.05rem;
          font-weight: 700;
          color: var(--text-primary);
          margin-top: 0.1rem;
        }

        .goal-indicator {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          font-size: 0.74rem;
          color: var(--text-secondary);
          font-weight: 600;
        }

        .goal-dash-sample {
          width: 14px;
          height: 2px;
          border-top: 2px dashed var(--accent-primary);
        }

        .chart-svg-container {
          width: 100%;
          height: 180px;
        }

        .sleep-bar-chart {
          width: 100%;
          height: 100%;
          overflow: visible;
        }

        .bar-detail-tooltip {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          padding: 0.45rem 0.75rem;
          border-radius: var(--radius-sm);
          background: var(--card-mint);
          border: 1.5px solid var(--card-mint-border);
          font-size: 0.78rem;
        }

        .tooltip-date {
          color: var(--text-secondary);
        }

        .tooltip-duration {
          color: var(--accent-primary);
          font-weight: 800;
        }

        .tooltip-times {
          color: var(--text-muted);
          font-size: 0.72rem;
        }

        /* Highlights Summary */
        .summary-card {
          background: #FFFDF7;
          border: 2px solid #F6EED8;
          border-radius: var(--radius-lg);
          padding: 1.15rem;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          box-shadow: var(--shadow-soft);
        }

        .summary-card-title {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          font-size: 0.88rem;
          color: var(--text-primary);
          font-weight: 700;
        }

        .award-icon {
          color: var(--accent-sun);
        }

        .summary-stats-row {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 0.5rem;
          text-align: center;
        }

        .sum-stat-item {
          display: flex;
          flex-direction: column;
          gap: 0.2rem;
          background: #FFFFFF;
          border: 1.5px solid #F0E8D2;
          border-radius: var(--radius-sm);
          padding: 0.6rem 0.2rem;
        }

        .sum-stat-val {
          font-size: 1.05rem;
          font-weight: 800;
          color: var(--text-primary);
        }

        .sum-stat-lbl {
          font-size: 0.68rem;
          color: var(--text-muted);
          font-weight: 600;
        }

        .empty-analytics {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 0.5rem;
          padding: 2.5rem 1.5rem;
          background: #FFFFFF;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-lg);
        }

        .empty-icon {
          color: var(--text-muted);
        }
      `}</style>
    </div>
  );
};
