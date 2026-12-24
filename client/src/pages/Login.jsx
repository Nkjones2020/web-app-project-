import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { useLoad } from '../utils/useLoad';
import { LogIn, Shield, User, KeyRound, Mail, Sparkles } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const { data: options } = useLoad(() => api.getOptions(), []);
  const navigate = useNavigate();
  const location = useLocation();
  const target = location.state?.from;
  const from = target ? `${target.pathname}${target.search || ''}` : '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to authenticate');
    } finally {
      setLoading(false);
    }
  };

  // Quick fill helper for demo accounts
  const quickLoginAs = async (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setLoading(true);
    setError('');
    try {
      await login(demoEmail, demoPassword);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container auth-page">
      <div className="auth-card card">
        <div className="auth-header">
          <div className="auth-logo-badge">
            <span className="crest-knust">KNUST</span>
          </div>
          <h1 className="auth-title">Log into FindIt</h1>
          <p className="auth-sub">Access your campus reports, track claims, and receive matching alerts.</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="login-email" className="form-label">KNUST Email / Student Email</label>
            <div className="input-with-icon">
              <Mail size={18} className="input-icon" />
              <input
                id="login-email"
                type="email"
                className="form-control"
                placeholder="e.g. kwame.mensah@st.knust.edu.gh"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="form-label">Password</label>
            <div className="input-with-icon">
              <KeyRound size={18} className="input-icon" />
              <input
                id="login-password"
                type="password"
                className="form-control"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary full-width mt-3" disabled={loading}>
            <LogIn size={18} />
            <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
          </button>
        </form>

        {/* Demo logins exist only in the local demo database, so this is left out of the deployed site */}
        {import.meta.env.DEV && <div className="demo-credentials-box">
          <div className="demo-box-header">
            <Sparkles size={14} className="text-gold" />
            <span>Quick Demo Accounts (1-Click Fill)</span>
          </div>
          <div className="demo-btns-grid">
            <button
              type="button"
              className="demo-btn"
              onClick={() => quickLoginAs('kwame.mensah@st.knust.edu.gh', 'password123')}
            >
              <User size={14} />
              <div>
                <strong>Kwame Mensah</strong>
                <small>Student (Unity Hall)</small>
              </div>
            </button>

            <button
              type="button"
              className="demo-btn"
              onClick={() => quickLoginAs('admin.security@knust.edu.gh', 'adminpassword')}
            >
              <Shield size={14} />
              <div>
                <strong>Security Admin</strong>
                <small>Admin (Security Post)</small>
              </div>
            </button>
          </div>
        </div>}

        {options?.passwordReset && (
          <div className="auth-footer-link">
            <Link to="/forgot-password">Forgot your password?</Link>
          </div>
        )}
        <div className="auth-footer-link">
          Don't have an account yet? <Link to="/signup">Register here</Link>
        </div>
      </div>
    </div>
  );
}

