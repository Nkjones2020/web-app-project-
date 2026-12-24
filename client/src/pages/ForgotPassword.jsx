import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      setMessage((await api.forgotPassword(email)).message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="container auth-page">
      <div className="auth-card card">
        <div className="auth-header">
          <div className="auth-logo-badge">
            <span className="crest-knust">KNUST</span>
          </div>
          <h1 className="auth-title">Reset your password</h1>
          <p className="auth-sub">Enter your email and we'll send you a link to choose a new password.</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {message ? (
          <div className="alert alert-success">{message} It expires in 30 minutes.</div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="forgot-email" className="form-label">Email</label>
              <input
                id="forgot-email"
                type="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary full-width mt-3" disabled={sending}>
              {sending ? 'Sending...' : 'Send reset link'}
            </button>
          </form>
        )}

        <div className="auth-footer-link">
          <Link to="/login">Back to sign in</Link>
        </div>
      </div>
    </div>
  );
}
