import React, { useState } from 'react';
import { X, Plus, Calendar, Clock } from 'lucide-react';
import type { SleepQuality } from '../types/sleep';
import { formatDuration, formatSleepDate } from '../utils/sleepMath';
import { useSleep } from '../context/SleepContext';

interface ManualEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialDate?: string; // YYYY-MM-DD
}

const COMMON_TAGS = [
  'deep sleep',
  'reading',
  'workout',
  'meditation',
  'caffeine late',
  'late screen',
  'woke up mid-night',
  'nap'
];

export const ManualEntryModal: React.FC<ManualEntryModalProps> = ({
  isOpen,
  onClose,
  initialDate
}) => {
  const { addManualSession, isSyncing } = useSleep();

  // Default to yesterday or provided date
  const defaultDate = initialDate || (() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  })();

  const [date, setDate] = useState<string>(defaultDate);
  const [bedtimeTime, setBedtimeTime] = useState<string>('23:30'); // 11:30 PM
  const [wakeTime, setWakeTime] = useState<string>('07:30');      // 07:30 AM
  const [quality, setQuality] = useState<SleepQuality>(4);
  const [selectedTags, setSelectedTags] = useState<string[]>(['deep sleep']);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  // Compute duration in real time
  const calculateSessionTimes = () => {
    // Bedtime on selected date
    const [bH, bM] = bedtimeTime.split(':').map(Number);
    const [wH, wM] = wakeTime.split(':').map(Number);

    const start = new Date(`${date}T00:00:00`);
    start.setHours(bH, bM, 0, 0);

    const end = new Date(`${date}T00:00:00`);
    // If wake time is less than or equal to bedtime, it wrapped over to next day
    if (wH < bH || (wH === bH && wM <= bM)) {
      end.setDate(end.getDate() + 1);
    }
    end.setHours(wH, wM, 0, 0);

    const diffMinutes = Math.max(1, Math.round((end.getTime() - start.getTime()) / (60 * 1000)));

    return {
      startIso: start.toISOString(),
      endIso: end.toISOString(),
      durationMinutes: diffMinutes
    };
  };

  const { startIso, endIso, durationMinutes } = calculateSessionTimes();

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addManualSession({
        startTime: startIso,
        endTime: endIso,
        quality,
        tags: selectedTags,
        notes
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-container" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <div className="plus-icon-box">
              <Plus size={22} className="plus-icon" />
            </div>
            <div>
              <h2 className="modal-title">log past sleep</h2>
              <p className="modal-subtitle">manually add a sleep session</p>
            </div>
          </div>
          <button className="btn-icon" onClick={onClose} aria-label="close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} className="modal-body">
          {/* Date Selection */}
          <div className="form-group">
            <label className="input-label">
              <Calendar size={14} />
              <span>date (night of)</span>
            </label>
            <input
              type="date"
              className="time-input"
              value={date}
              onChange={e => setDate(e.target.value)}
              required
            />
          </div>

          {/* Times Grid */}
          <div className="times-grid">
            <div className="form-group">
              <label className="input-label">
                <Clock size={14} />
                <span>fell asleep</span>
              </label>
              <input
                type="time"
                className="time-input"
                value={bedtimeTime}
                onChange={e => setBedtimeTime(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="input-label">
                <Clock size={14} />
                <span>woke up</span>
              </label>
              <input
                type="time"
                className="time-input"
                value={wakeTime}
                onChange={e => setWakeTime(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Computed Duration Banner */}
          <div className="duration-preview-card">
            <div className="duration-preview-col">
              <span className="duration-label">calculated duration:</span>
              <span className="duration-val mono">{formatDuration(durationMinutes)}</span>
            </div>
            <div className="duration-preview-col right">
              <span className="duration-label">accumulates to:</span>
              <span className="accumulated-date mono">{formatSleepDate(startIso)}</span>
            </div>
          </div>

          {/* Quality Rating */}
          <div className="form-group">
            <label className="input-label">
              <span>sleep quality</span>
            </label>
            <div className="rating-select-row">
              {([1, 2, 3, 4, 5] as SleepQuality[]).map(val => (
                <button
                  key={val}
                  type="button"
                  className={`rating-pill-btn ${quality === val ? 'active' : ''}`}
                  onClick={() => setQuality(val)}
                >
                  {val === 1 ? '1 😫' : val === 2 ? '2 🥱' : val === 3 ? '3 😐' : val === 4 ? '4 😊' : '5 ⚡'}
                </button>
              ))}
            </div>
          </div>

          {/* Tags */}
          <div className="form-group">
            <label className="input-label">
              <span>habits & tags</span>
            </label>
            <div className="tags-grid">
              {COMMON_TAGS.map(tag => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    className={`tag-chip ${active ? 'active' : ''}`}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div className="form-group">
            <label className="input-label">
              <span>notes</span>
            </label>
            <textarea
              className="notes-textarea"
              placeholder="how did you sleep? any wakeups?"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
              cancel
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>
              {saving || isSyncing ? 'saving...' : 'add session'}
            </button>
          </div>
        </form>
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
          gap: 1.2rem;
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

        .modal-title-wrap {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .plus-icon-box {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          background: var(--card-mint);
          border: 1.5px solid var(--card-mint-border);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .plus-icon {
          color: var(--accent-primary);
        }

        .modal-title {
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .modal-subtitle {
          font-size: 0.82rem;
          color: var(--text-secondary);
        }

        .modal-body {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
        }

        .input-label {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          font-size: 0.8rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .times-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.75rem;
        }

        .time-input {
          background: #F8FCFB;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-md);
          color: var(--text-primary);
          font-family: var(--font-body);
          font-size: 0.95rem;
          padding: 0.7rem;
          outline: none;
        }

        .time-input:focus {
          border-color: var(--accent-primary);
        }

        .duration-preview-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.75rem 1rem;
          border-radius: var(--radius-md);
          background: var(--card-mint);
          border: 1.5px solid var(--card-mint-border);
        }

        .duration-preview-col {
          display: flex;
          flex-direction: column;
          gap: 0.1rem;
        }

        .duration-preview-col.right {
          align-items: flex-end;
          text-align: right;
        }

        .duration-label {
          font-size: 0.82rem;
          color: var(--text-secondary);
          font-weight: 600;
        }

        .duration-val {
          font-size: 1.1rem;
          font-weight: 800;
          color: var(--accent-primary);
        }

        .accumulated-date {
          font-size: 0.95rem;
          font-weight: 800;
          color: var(--accent-primary);
        }

        .rating-select-row {
          display: flex;
          gap: 0.4rem;
        }

        .rating-pill-btn {
          flex: 1;
          padding: 0.5rem 0.2rem;
          border-radius: var(--radius-sm);
          background: #F8FCFB;
          border: 1.5px solid var(--border-medium);
          color: var(--text-secondary);
          font-size: 0.8rem;
          font-weight: 700;
        }

        .rating-pill-btn.active {
          background: var(--card-mint);
          border-color: var(--accent-primary);
          color: var(--accent-primary);
        }

        .tags-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 0.4rem;
        }

        .tag-chip {
          padding: 0.3rem 0.65rem;
          border-radius: var(--radius-full);
          font-size: 0.76rem;
          font-weight: 600;
          background: #F4FAF8;
          border: 1.5px solid var(--border-medium);
          color: var(--text-secondary);
        }

        .tag-chip.active {
          background: var(--card-mint);
          border-color: var(--accent-primary);
          color: var(--accent-primary);
        }

        .notes-textarea {
          width: 100%;
          background: #F8FCFB;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-md);
          padding: 0.65rem;
          color: var(--text-primary);
          font-family: inherit;
          font-size: 0.85rem;
          resize: none;
          outline: none;
        }

        .notes-textarea:focus {
          border-color: var(--accent-primary);
        }

        .modal-footer {
          display: flex;
          gap: 0.75rem;
          margin-top: 0.5rem;
        }

        .flex-1 {
          flex: 1;
        }
      `}</style>
    </div>
  );
};
