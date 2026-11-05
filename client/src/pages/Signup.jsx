import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserPlus, Mail, Lock, User, Phone, Home, BookOpen } from 'lucide-react';

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    indexNumber: '',
    department: '',
    hall: '',
    phone: '',
    role: 'student'
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (field, val) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await signup(formData);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Signup failed');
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
          <h1 className="auth-title">Create FindIt Account</h1>
          <p className="auth-sub">Register with your campus details to report items and submit ownership claims.</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label className="form-label" htmlFor="signup-name">Full Name <span className="req">*</span></label>
            <input
              id="signup-name"
              type="text"
              className="form-control"
              placeholder="e.g. Kwame Mensah"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="signup-email">Campus Email <span className="req">*</span></label>
            <input
              id="signup-email"
              type="email"
              className="form-control"
              placeholder="name@st.knust.edu.gh"
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group flex-1">
              <label className="form-label" htmlFor="signup-index">Index Number / Staff ID</label>
              <input
                id="signup-index"
                type="text"
                className="form-control"
                placeholder="e.g. 20849201"
                value={formData.indexNumber}
                onChange={(e) => handleChange('indexNumber', e.target.value)}
              />
            </div>

            <div className="form-group flex-1">
              <label className="form-label" htmlFor="signup-phone">Phone / WhatsApp <span className="req">*</span></label>
              <input
                id="signup-phone"
                type="tel"
                className="form-control"
                placeholder="+233 24 123 4567"
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group flex-1">
              <label className="form-label" htmlFor="signup-dept">Department / Faculty</label>
              <input
                id="signup-dept"
                type="text"
                className="form-control"
                placeholder="e.g. Computer Engineering"
                value={formData.department}
                onChange={(e) => handleChange('department', e.target.value)}
              />
            </div>

            <div className="form-group flex-1">
              <label className="form-label" htmlFor="signup-hall">Hall / Hostel</label>
              <input
                id="signup-hall"
                type="text"
                className="form-control"
                placeholder="e.g. Unity Hall, Brunei"
                value={formData.hall}
                onChange={(e) => handleChange('hall', e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="signup-password">Password <span className="req">*</span></label>
            <input
              id="signup-password"
              type="password"
              className="form-control"
              placeholder="At least 6 characters"
              value={formData.password}
              onChange={(e) => handleChange('password', e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary full-width mt-3" disabled={loading}>
            <UserPlus size={18} />
            <span>{loading ? 'Creating Account...' : 'Register Account'}</span>
          </button>
        </form>

        <div className="auth-footer-link">
          Already have an account? <Link to="/login">Sign in here</Link>
        </div>
      </div>
    </div>
  );
}

