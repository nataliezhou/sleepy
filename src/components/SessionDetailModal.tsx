import React, { useState } from 'react';
import { X, Trash2, Clock, Sheet, Edit2 } from 'lucide-react';
import type { SleepSession, SleepQuality } from '../types/sleep';
import { formatDuration, formatIsoTime, formatSleepDate } from '../utils/sleepMath';
import { useSleep } from '../context/SleepContext';

interface SessionDetailModalProps {
  session: SleepSession | null;
  onClose: () => void;
}

export const SessionDetailModal: React.FC<SessionDetailModalProps> = ({ session, onClose }) => {
  const { deleteSession, syncSession, isSyncing, updateSession } = useSleep();
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [notes, setNotes] = useState(session?.notes || '');
  const [quality, setQuality] = useState<SleepQuality>(session?.quality || 4);

  if (!session) return null;

  const handleDelete = () => {
    if (window.confirm('delete this sleep record?')) {
      deleteSession(session.id);
      onClose();
    }
  };

  const handleSync = async () => {
    setSyncStatusMsg('syncing to google sheets...');
    const res = await syncSession(session.id);
    setSyncStatusMsg(res.message);
    setTimeout(() => setSyncStatusMsg(null), 3500);
  };

  const handleSaveEdit = () => {
    updateSession({
      ...session,
      notes,
      quality
    });
    setIsEditing(false);
  };

  const qualityEmojis = {
    1: '😫 exhausted',
    2: '🥱 restless',
    3: '😐 fair',
    4: '😊 rested',
    5: '⚡ recharged'
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-container" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{formatSleepDate(session.startTime).toLowerCase()}</h2>
            <span className="modal-subtitle">sleep summary</span>
          </div>
          <button className="btn-icon" onClick={onClose} aria-label="close">
            <X size={18} />
          </button>
        </div>

        <div className="duration-highlight-box">
          <span className="duration-big mono">{formatDuration(session.durationMinutes)}</span>
          <span className="duration-hours-tag mono">
            ({(session.durationMinutes / 60).toFixed(1)} hrs)
          </span>
        </div>

        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">
              <Clock size={13} />
              <span>bedtime</span>
            </span>
            <span className="detail-value">{formatIsoTime(session.startTime).toLowerCase()}</span>
          </div>

          <div className="detail-item">
            <span className="detail-label">
              <Clock size={13} />
              <span>wake time</span>
            </span>
            <span className="detail-value">{formatIsoTime(session.endTime).toLowerCase()}</span>
          </div>
        </div>

        {/* Quality Rating */}
        <div className="section-block">
          <span className="section-title">sleep quality</span>
          {isEditing ? (
            <div className="quality-edit-row">
              {([1, 2, 3, 4, 5] as SleepQuality[]).map(q => (
                <button
                  key={q}
                  className={`tag-chip ${quality === q ? 'active' : ''}`}
                  onClick={() => setQuality(q)}
                >
                  {qualityEmojis[q]}
                </button>
              ))}
            </div>
          ) : (
            <div className="quality-pill">
              <span>{qualityEmojis[session.quality]}</span>
            </div>
          )}
        </div>

        {/* Tags */}
        {session.tags && session.tags.length > 0 && (
          <div className="section-block">
            <span className="section-title">tags & factors</span>
            <div className="tags-wrap">
              {session.tags.map(t => (
                <span key={t} className="tag-pill active">
                  {t.toLowerCase()}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        <div className="section-block">
          <span className="section-title">notes</span>
          {isEditing ? (
            <textarea
              className="notes-input"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
            />
          ) : (
            <p className="notes-text">{session.notes || 'no notes logged.'}</p>
          )}
        </div>

        {syncStatusMsg && (
          <div className="sync-status-toast">
            <span>{syncStatusMsg.toLowerCase()}</span>
          </div>
        )}

        <div className="modal-actions-row">
          <button className="btn-icon danger-btn" onClick={handleDelete} title="delete record">
            <Trash2 size={16} />
          </button>

          {isEditing ? (
            <button className="btn-primary flex-1" onClick={handleSaveEdit}>
              save changes
            </button>
          ) : (
            <>
              <button
                className="btn-secondary"
                onClick={() => setIsEditing(true)}
              >
                <Edit2 size={14} />
                <span>edit</span>
              </button>

              <button
                className="btn-secondary flex-1"
                onClick={handleSync}
                disabled={isSyncing}
                title="send row to google sheets"
              >
                <Sheet size={15} />
                <span>{session.syncedToSheets ? 're-sync sheets' : 'sync to sheets'}</span>
              </button>
            </>
          )}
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
          gap: 1.25rem;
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

        .duration-highlight-box {
          display: flex;
          align-items: baseline;
          gap: 0.5rem;
          background: var(--card-mint);
          border: 1.5px solid var(--card-mint-border);
          border-radius: var(--radius-md);
          padding: 1rem;
          justify-content: center;
        }

        .duration-big {
          font-size: 1.75rem;
          font-weight: 800;
          color: var(--accent-primary);
        }

        .duration-hours-tag {
          font-size: 0.9rem;
          color: var(--text-secondary);
          font-weight: 600;
        }

        .detail-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.75rem;
        }

        .detail-item {
          background: #F8FCFB;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-md);
          padding: 0.85rem;
          display: flex;
          flex-direction: column;
          gap: 0.3rem;
        }

        .detail-label {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          font-size: 0.76rem;
          color: var(--text-muted);
          font-weight: 700;
        }

        .detail-value {
          font-size: 1.05rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .section-block {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }

        .section-title {
          font-size: 0.8rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .quality-pill {
          display: inline-flex;
          align-items: center;
          padding: 0.4rem 0.85rem;
          border-radius: var(--radius-full);
          background: var(--card-mint);
          border: 1.5px solid var(--card-mint-border);
          color: var(--accent-primary);
          font-size: 0.85rem;
          font-weight: 700;
          align-self: flex-start;
        }

        .quality-edit-row {
          display: flex;
          flex-wrap: wrap;
          gap: 0.35rem;
        }

        .tags-wrap {
          display: flex;
          flex-wrap: wrap;
          gap: 0.35rem;
        }

        .notes-text {
          font-size: 0.85rem;
          color: var(--text-secondary);
          line-height: 1.4;
          background: #F8FCFB;
          border: 1.5px solid var(--border-medium);
          padding: 0.75rem;
          border-radius: var(--radius-sm);
        }

        .notes-input {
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

        .notes-input:focus {
          border-color: var(--accent-primary);
        }

        .sync-status-toast {
          background: #D1FAE5;
          border: 1px solid #A7F3D0;
          color: #065F46;
          padding: 0.5rem 0.75rem;
          border-radius: var(--radius-sm);
          font-size: 0.8rem;
          text-align: center;
          font-weight: 600;
        }

        .modal-actions-row {
          display: flex;
          gap: 0.75rem;
          margin-top: 0.5rem;
        }

        .danger-btn {
          color: #EF4444;
          background: #FEF2F2;
          border-color: #FECACA;
        }

        .danger-btn:hover {
          background: #FEE2E2;
        }
      `}</style>
    </div>
  );
};
