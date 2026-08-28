import React, { useState } from 'react';
import { UserCheck, LogOut, Key, UploadCloud, Check, ShieldCheck, Moon, Sparkles } from 'lucide-react';
import { useSleep } from '../context/SleepContext';

const GoogleIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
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

export const AccountView: React.FC = () => {
  const {
    user,
    sessions,
    signInWithGoogle,
    signInAsGuest,
    signInWithEmail,
    signUpWithEmail,
    logout,
    uploadLocalDataToCloud
  } = useSleep();

  const [emailInput, setEmailInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [isSignUpMode, setIsSignUpMode] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncSuccessMsg, setSyncSuccessMsg] = useState<string | null>(null);

  const handleGoogleSignIn = () => {
    setAuthLoading(true);
    setAuthError(null);
    signInWithGoogle()
      .catch((err: unknown) => {
        const error = err as Error;
        if (error.message.includes('auth/configuration-not-found') || error.message.includes('operation-not-allowed')) {
          setAuthError('google sign-in provider is not enabled yet in your firebase console (authentication > sign-in method > google).');
        } else if (error.message.includes('auth/popup-closed-by-user')) {
          setAuthError('sign-in window was closed before completing.');
        } else {
          setAuthError(error.message);
        }
      })
      .finally(() => {
        setAuthLoading(false);
      });
  };

  const handleGuestSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInAsGuest();
    } catch (err: unknown) {
      const error = err as Error;
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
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
      setEmailInput('');
      setPassInput('');
    } catch (err: unknown) {
      const error = err as Error;
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUploadLocal = async () => {
    try {
      const count = await uploadLocalDataToCloud();
      setSyncSuccessMsg(`successfully synced ${count} sleep records!`);
      setTimeout(() => setSyncSuccessMsg(null), 3500);
    } catch (err: unknown) {
      const error = err as Error;
      setAuthError(error.message);
    }
  };

  const totalNights = sessions.length;
  const totalHours = (sessions.reduce((acc, s) => acc + s.durationMinutes, 0) / 60).toFixed(0);

  return (
    <div className="account-view-container">
      {/* Header Profile Section */}
      <div className="profile-header-card">
        <div className="avatar-mascot-wrapper">
          {user?.photoURL ? (
            <img src={user.photoURL} alt="user profile" className="avatar-mascot-img" />
          ) : (
            <img src="/moon-icon.svg" alt="sleep mascot" className="avatar-mascot-img" />
          )}
          <span className="mascot-sparkle">✨</span>
        </div>

        {user ? (
          <div className="profile-info-block">
            <span className="user-greeting">welcome back</span>
            <h2 className="user-email-title">
              {user.displayName || user.email || 'guest user'}
            </h2>
            <div className="cloud-status-pill">
              <span className="cloud-live-dot"></span>
              <span>synced & active</span>
            </div>
          </div>
        ) : (
          <div className="profile-info-block">
            <h2 className="user-email-title">user account</h2>
            <p className="profile-subtitle">sign in to sync your sleep logs securely</p>
          </div>
        )}
      </div>

      {user ? (
        /* Logged In State */
        <div className="logged-in-content">
          {/* Quick Stats Grid */}
          <div className="account-stats-grid">
            <div className="account-stat-card mint">
              <div className="stat-icon-row">
                <Moon size={16} color="var(--accent-primary)" />
                <span className="stat-label">logged</span>
              </div>
              <span className="stat-number">{totalNights}</span>
              <span className="stat-sub">nights tracked</span>
            </div>

            <div className="account-stat-card butter">
              <div className="stat-icon-row">
                <Sparkles size={16} color="#D97706" />
                <span className="stat-label">total</span>
              </div>
              <span className="stat-number">{totalHours} hrs</span>
              <span className="stat-sub">time in bed</span>
            </div>
          </div>

          {/* Clean Account Details Card */}
          <div className="account-card">
            <div className="card-header-row">
              <ShieldCheck size={18} color="var(--accent-primary)" />
              <div>
                <h3 className="card-title">account details</h3>
                <p className="card-desc">your sleep records are securely saved and synced</p>
              </div>
            </div>

            {user.email && (
              <div className="info-row">
                <span className="info-label">email:</span>
                <span className="info-value">{user.email}</span>
              </div>
            )}

            {user.displayName && (
              <div className="info-row">
                <span className="info-label">name:</span>
                <span className="info-value">{user.displayName}</span>
              </div>
            )}

            <div className="info-row">
              <span className="info-label">status:</span>
              <span className="info-value">active & synced ✨</span>
            </div>

            {syncSuccessMsg && (
              <div className="success-toast">
                <Check size={14} />
                <span>{syncSuccessMsg}</span>
              </div>
            )}

            {authError && (
              <div className="error-toast">
                <span>{authError}</span>
              </div>
            )}

            <div className="card-actions-list">
              <button className="btn-secondary account-action-btn" onClick={handleUploadLocal}>
                <UploadCloud size={16} />
                <span>sync local sleep logs</span>
              </button>

              <button className="btn-secondary account-action-btn danger-action" onClick={logout}>
                <LogOut size={16} />
                <span>sign out</span>
              </button>
            </div>
          </div>

          {/* If Anonymous Guest: Show Option to Upgrade */}
          {user.isAnonymous && (
            <div className="account-card">
              <div className="card-header-row">
                <UserCheck size={18} color="var(--accent-primary)" />
                <div>
                  <h3 className="card-title">upgrade to permanent account</h3>
                  <p className="card-desc">sign in with google to keep your data synced across devices</p>
                </div>
              </div>

              <button
                className="google-oauth-btn"
                onClick={handleGoogleSignIn}
                disabled={authLoading}
              >
                <GoogleIcon size={20} />
                <span>{authLoading ? 'connecting...' : 'continue with google'}</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Logged Out / Sign In State */
        <div className="logged-out-content">
          <div className="account-card">
            <h3 className="card-title" style={{ textAlign: 'center' }}>
              sign in to sleep tracker
            </h3>
            <p className="card-desc" style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
              sync your sleep history securely with google cloud
            </p>

            {/* Prominent Google OAuth Button */}
            <button
              className="google-oauth-btn"
              onClick={handleGoogleSignIn}
              disabled={authLoading}
            >
              <GoogleIcon size={20} />
              <span>{authLoading ? 'signing in with google...' : 'continue with google'}</span>
            </button>

            {authError && (
              <div className="error-toast" style={{ marginTop: '0.6rem' }}>
                <span>{authError}</span>
              </div>
            )}

            <div className="section-divider">
              <span>or sign in without google</span>
            </div>

            {/* 1-Tap Guest Login */}
            <button
              className="btn-secondary guest-quick-btn"
              onClick={handleGuestSignIn}
              disabled={authLoading}
            >
              <Key size={16} />
              <span>1-tap private guest login</span>
            </button>

            <div className="section-divider" style={{ margin: '0.6rem 0' }}>
              <span>or with email</span>
            </div>

            <form onSubmit={handleAuthSubmit} className="auth-form-body">
              <div className="field-group">
                <label className="field-label">email</label>
                <input
                  type="email"
                  className="text-input"
                  placeholder="your-email@example.com"
                  value={emailInput}
                  onChange={e => setEmailInput(e.target.value)}
                  required
                />
              </div>

              <div className="field-group">
                <label className="field-label">password</label>
                <input
                  type="password"
                  className="text-input"
                  placeholder="••••••••"
                  value={passInput}
                  onChange={e => setPassInput(e.target.value)}
                  required
                />
              </div>

              {authError && (
                <div className="error-toast">
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn-secondary"
                disabled={authLoading}
                style={{ justifyContent: 'center', marginTop: '0.2rem' }}
              >
                <span>
                  {authLoading
                    ? 'processing...'
                    : isSignUpMode
                    ? 'create account'
                    : 'sign in with email'}
                </span>
              </button>

              <button
                type="button"
                className="toggle-auth-link"
                onClick={() => setIsSignUpMode(!isSignUpMode)}
              >
                {isSignUpMode
                  ? 'already have an account? sign in'
                  : "don't have an account? sign up"}
              </button>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .account-view-container {
          padding: 0.5rem 1.25rem 6rem;
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
          max-width: 440px;
          margin: 0 auto;
          width: 100%;
        }

        .profile-header-card {
          background: #FFFFFF;
          border: 2px solid var(--border-medium);
          border-radius: 28px;
          padding: 1.4rem 1.25rem;
          display: flex;
          align-items: center;
          gap: 1rem;
          box-shadow: var(--shadow-soft);
        }

        .avatar-mascot-wrapper {
          position: relative;
          width: 62px;
          height: 62px;
          border-radius: 50%;
          background: var(--card-mint);
          border: 2px solid var(--card-mint-border);
          padding: 4px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: visible;
        }

        .avatar-mascot-img {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          object-fit: cover;
        }

        .mascot-sparkle {
          position: absolute;
          top: -2px;
          right: -2px;
          font-size: 1rem;
        }

        .profile-info-block {
          display: flex;
          flex-direction: column;
          gap: 0.15rem;
          overflow: hidden;
        }

        .user-greeting {
          font-size: 0.75rem;
          font-weight: 700;
          color: var(--text-secondary);
        }

        .user-email-title {
          font-size: 1.1rem;
          font-weight: 800;
          color: var(--text-primary);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .profile-subtitle {
          font-size: 0.8rem;
          color: var(--text-secondary);
          line-height: 1.3;
        }

        .cloud-status-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.2rem 0.6rem;
          border-radius: var(--radius-full);
          background: #E2F5F2;
          border: 1px solid #BCE5DD;
          font-size: 0.7rem;
          font-weight: 700;
          color: var(--accent-primary);
          align-self: flex-start;
          margin-top: 0.25rem;
        }

        .cloud-live-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #10B981;
          box-shadow: 0 0 6px #10B981;
        }

        .logged-in-content,
        .logged-out-content {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .account-stats-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.75rem;
        }

        .account-stat-card {
          border-radius: 24px;
          padding: 1.1rem;
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }

        .account-stat-card.mint {
          background: var(--card-mint);
          border: 1.5px solid var(--card-mint-border);
        }

        .account-stat-card.butter {
          background: var(--card-butter);
          border: 1.5px solid var(--card-butter-border);
        }

        .stat-icon-row {
          display: flex;
          align-items: center;
          gap: 0.35rem;
        }

        .stat-label {
          font-size: 0.75rem;
          font-weight: 700;
          color: var(--text-secondary);
        }

        .stat-number {
          font-size: 1.5rem;
          font-weight: 800;
          color: var(--text-primary);
          margin-top: 0.1rem;
        }

        .stat-sub {
          font-size: 0.75rem;
          color: var(--text-muted);
          font-weight: 600;
        }

        .account-card {
          background: #FFFFFF;
          border: 2px solid var(--border-medium);
          border-radius: 28px;
          padding: 1.35rem;
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
          box-shadow: var(--shadow-soft);
        }

        .card-header-row {
          display: flex;
          align-items: flex-start;
          gap: 0.65rem;
        }

        .card-title {
          font-size: 0.98rem;
          font-weight: 800;
          color: var(--text-primary);
        }

        .card-desc {
          font-size: 0.78rem;
          color: var(--text-secondary);
          margin-top: 0.1rem;
        }

        /* Official styled Google OAuth Button */
        .google-oauth-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          width: 100%;
          padding: 0.85rem 1rem;
          border-radius: var(--radius-full);
          background: #FFFFFF;
          border: 2px solid #E2E8F0;
          color: #1E293B;
          font-size: 0.92rem;
          font-weight: 700;
          cursor: pointer;
          transition: all var(--transition-fast);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
        }

        .google-oauth-btn:hover {
          background: #F8FAFC;
          border-color: #CBD5E1;
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
        }

        .guest-quick-btn {
          width: 100%;
          justify-content: center;
          padding: 0.75rem;
          font-size: 0.85rem;
        }

        .info-row {
          display: flex;
          gap: 0.5rem;
          font-size: 0.82rem;
        }

        .info-label {
          color: var(--text-muted);
          font-weight: 700;
        }

        .info-value {
          color: var(--text-primary);
          font-weight: 600;
        }

        .uid-display-box {
          background: #F8FCFB;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-md);
          padding: 0.55rem 0.75rem;
          display: flex;
          gap: 0.4rem;
          font-size: 0.75rem;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .uid-label {
          color: var(--text-muted);
          font-weight: 700;
        }

        .uid-value {
          color: var(--text-primary);
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .card-actions-list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          margin-top: 0.25rem;
        }

        .account-action-btn {
          justify-content: center;
          font-size: 0.82rem;
          padding: 0.65rem 0.85rem;
        }

        .danger-action {
          color: #EF4444;
          background: #FEF2F2;
          border-color: #FECACA;
        }

        .danger-action:hover {
          background: #FEE2E2;
        }

        .section-divider {
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          margin: 0.5rem 0;
          font-size: 0.74rem;
          color: var(--text-muted);
          font-weight: 600;
        }

        .section-divider::before,
        .section-divider::after {
          content: '';
          flex: 1;
          height: 1px;
          background: var(--border-subtle);
          margin: 0 0.5rem;
        }

        .auth-form-body {
          display: flex;
          flex-direction: column;
          gap: 0.7rem;
        }

        .field-group {
          display: flex;
          flex-direction: column;
          gap: 0.3rem;
        }

        .field-label {
          font-size: 0.78rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .text-input {
          width: 100%;
          background: #F8FCFB;
          border: 1.5px solid var(--border-medium);
          border-radius: var(--radius-md);
          padding: 0.65rem 0.85rem;
          font-size: 0.85rem;
          color: var(--text-primary);
          outline: none;
        }

        .text-input:focus {
          border-color: var(--accent-primary);
        }

        .toggle-auth-link {
          background: none;
          border: none;
          color: var(--accent-primary);
          font-size: 0.78rem;
          font-weight: 700;
          text-decoration: underline;
          cursor: pointer;
          text-align: center;
          padding: 0.25rem;
        }

        .success-toast {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          background: #D1FAE5;
          border: 1px solid #A7F3D0;
          color: #065F46;
          padding: 0.55rem 0.75rem;
          border-radius: var(--radius-sm);
          font-size: 0.8rem;
          font-weight: 700;
        }

        .error-toast {
          background: #FEF2F2;
          border: 1px solid #FECACA;
          color: #DC2626;
          padding: 0.65rem 0.85rem;
          border-radius: var(--radius-sm);
          font-size: 0.78rem;
          font-weight: 600;
          line-height: 1.4;
        }
      `}</style>
    </div>
  );
};
