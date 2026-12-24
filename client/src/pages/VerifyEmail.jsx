import React, { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function VerifyEmail() {
  const { user, verifyEmail } = useAuth();
  const from = useLocation().state?.from;
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Also runs right after a correct code, returning to the page they came from.
  if (user.emailVerified) return <Navigate to={from ? `${from.pathname}${from.search || ''}` : '/'} replace />;

  const run = async (action) => {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    run(() => verifyEmail(code));
  };

  return (
    <div className="container auth-page">
      <div className="auth-card card">
        <div className="auth-header">
          <div className="auth-logo-badge">
            <span className="crest-knust">KNUST</span>
          </div>
          <h1 className="auth-title">Verify your email</h1>
          <p className="auth-sub">
            We sent a 6-digit code to <strong>{user.email}</strong>. You need it before you can post or claim items.
            Check your spam folder too.
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="verify-code" className="form-label">6-digit code</label>
            <input
              id="verify-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className="form-control"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary full-width mt-3" disabled={busy || code.length !== 6}>
            Verify
          </button>
        </form>

        <div className="auth-footer-link">
          <button
            type="button"
            className="text-btn"
            disabled={busy}
            onClick={() => run(async () => setMessage((await api.resendCode()).message))}
          >
            Send a new code
          </button>
        </div>
      </div>
    </div>
  );
}
