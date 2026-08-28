import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, Sun, X, Star, Check } from 'lucide-react';
import type { SleepQuality } from '../types/sleep';
import { formatDuration } from '../utils/sleepMath';
import { useSleep } from '../context/SleepContext';

interface WakeUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  startTime: string;
}

const COMMON_TAGS = [
  'deep sleep',
  'no screens',
  'reading',
  'workout',
  'meditation',
  'caffeine late',
  'late screen',
  'woke up mid-night',
  'warm room',
  'melatonin'
];

export const WakeUpModal: React.FC<WakeUpModalProps> = ({ isOpen, onClose, startTime }) => {
  const { wakeUp, settings, isSyncing } = useSleep();
  const [quality, setQuality] = useState<SleepQuality>(4);
  const [selectedTags, setSelectedTags] = useState<string[]>(['deep sleep']);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Compute live duration
  const startMs = new Date(startTime).getTime();
  const nowMs = Date.now();
  const durationMinutes = Math.max(1, Math.round((nowMs - startMs) / (60 * 1000)));
  const meetsGoal = durationMinutes >= settings.targetHours * 60;

  useEffect(() => {
    if (isOpen && meetsGoal) {
      // Trigger a tasteful celebratory confetti burst
      try {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#29A396', '#48B6AA', '#F59E0B', '#10B981']
        });
      } catch {
        // ignore
      }
    }
  }, [isOpen, meetsGoal]);

  if (!isOpen) return null;

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await wakeUp(quality, selectedTags, notes);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const qualityLabels = {
    1: { label: 'exhausted', emoji: '😫' },
    2: { label: 'restless', emoji: '🥱' },
    3: { label: 'fair', emoji: '😐' },
    4: { label: 'well rested', emoji: '😊' },
    5: { label: 'super recharged', emoji: '⚡' }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-container" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <div className="wake-icon-box">
              <Sun size={24} className="sun-icon" />
            </div>
            <div>
              <h2 className="modal-title">good morning!</h2>
              <p className="modal-subtitle">you slept for <strong className="duration-highlight">{formatDuration(durationMinutes)}</strong></p>
            </div>
          </div>
          <button className="btn-icon" onClick={onClose} aria-label="close">
            <X size={18} />
          </button>
        </div>

        {meetsGoal && (
          <div className="goal-banner">
            <Sparkles size={16} className="sparkle-icon" />
            <span>target achieved! you reached your {settings.targetHours}h goal ✨</span>
          </div>
        )}

        <div className="modal-body">
          {/* Quality Rating */}
          <div className="form-section">
            <label className="section-label">how do you feel this morning?</label>
            <div className="quality-rating-row">
              {([1, 2, 3, 4, 5] as SleepQuality[]).map(val => {
                const isSelected = quality === val;
                return (
                  <button
                    key={val}
                    type="button"
                    className={`quality-btn ${isSelected ? 'selected' : ''}`}
                    onClick={() => setQuality(val)}
                  >
                    <span className="rating-emoji">{qualityLabels[val].emoji}</span>
                    <span className="rating-star">
                      <Star size={12} fill={isSelected ? '#F59E0B' : 'none'} color={isSelected ? '#F59E0B' : '#94A3B8'} />
                      <span>{val}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="quality-desc-label">
              feeling: <strong>{qualityLabels[quality].label}</strong>
            </div>
          </div>

          {/* Sleep Factors / Tags */}
          <div className="form-section">
            <label className="section-label">factors & habits</label>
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
                    {active && <Check size={12} />}
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div className="form-section">
            <label className="section-label">morning notes (optional)</label>
            <textarea
              className="notes-textarea"
              placeholder="dream notes, room temperature, how you felt..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          {settings.sheetsWebhookUrl && (
            <div className="sheets-sync-notice">
              <Check size={14} className="sync-check" />
              <span>will automatically sync to your google sheet</span>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose} disabled={saving}>
            cancel
          </button>
          <button className="btn-primary flex-1" onClick={handleSave} disabled={saving}>
            {saving || isSyncing ? 'saving...' : 'save sleep log'}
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
          -webkit-backdrop-filter: blur(8px);
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding: 0;
          animation: fadeIn 200ms ease;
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
          gap: 1.25rem;
          animation: slideUp 250ms cubic-bezier(0.16, 1, 0.3, 1);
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

        .wake-icon-box {
          width: 44px;
          height: 44px;
          border-radius: 14px;
          background: #FEF3C7;
          border: 1.5px solid #FDE68A;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .sun-icon {
          color: #F59E0B;
        }

        .modal-title {
          font-size: 1.3rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .modal-subtitle {
          font-size: 0.85rem;
          color: var(--text-secondary);
        }

        .duration-highlight {
          color: var(--accent-primary);
          font-weight: 800;
        }

        .goal-banner {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          background: #D1FAE5;
          border: 1px solid #A7F3D0;
          color: #065F46;
          padding: 0.6rem 0.85rem;
          border-radius: var(--radius-md);
          font-size: 0.82rem;
          font-weight: 700;
        }

        .sparkle-icon {
          color: #059669;
        }

        .modal-body {
          display: flex;
          flex-direction: column;
          gap: 1.2rem;
        }

        .section-label {
          font-size: 0.82rem;
          font-weight: 700;
          color: var(--text-primary);
          display: block;
          margin-bottom: 0.5rem;
        }

        .quality-rating-row {
          display: flex;
          justify-content: space-between;
          gap: 0.4rem;
        }

        .quality-btn {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.25rem;
          padding: 0.65rem 0.25rem;
          border-radius: var(--radius-md);
          background: #F8FCFB;
          border: 1.5px solid var(--border-medium);
          color: var(--text-secondary);
          transition: all var(--transition-fast);
        }

        .quality-btn:hover {
          background: var(--card-mint);
        }

        .quality-btn.selected {
          background: var(--card-mint);
          border-color: var(--accent-primary);
          color: var(--accent-primary);
          box-shadow: 0 4px 12px rgba(41, 163, 150, 0.2);
          transform: translateY(-2px);
        }

        .rating-emoji {
          font-size: 1.35rem;
        }

        .rating-star {
          display: flex;
          align-items: center;
          gap: 2px;
          font-size: 0.75rem;
          font-weight: 700;
        }

        .quality-desc-label {
          font-size: 0.82rem;
          color: var(--text-muted);
          margin-top: 0.35rem;
          text-align: center;
          font-weight: 600;
        }

        .quality-desc-label strong {
          color: var(--accent-primary);
        }

        .tags-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 0.4rem;
        }

        .tag-chip {
          padding: 0.35rem 0.75rem;
          border-radius: var(--radius-full);
          font-size: 0.78rem;
          font-weight: 600;
          background: #F4FAF8;
          border: 1.5px solid var(--border-medium);
          color: var(--text-secondary);
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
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
          padding: 0.75rem;
          color: var(--text-primary);
          font-family: inherit;
          font-size: 0.85rem;
          resize: none;
          outline: none;
        }

        .notes-textarea:focus {
          border-color: var(--accent-primary);
        }

        .sheets-sync-notice {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          font-size: 0.78rem;
          color: #059669;
          font-weight: 600;
        }

        .modal-footer {
          display: flex;
          gap: 0.75rem;
          margin-top: 0.5rem;
        }

        .flex-1 {
          flex: 1;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes slideUp {
          from { transform: translateY(50px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
};
