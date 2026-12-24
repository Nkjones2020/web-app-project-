import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useLoad } from '../utils/useLoad';
import ItemCard from '../components/ItemCard';
import { CATEGORIES, LOCATIONS } from '../utils/constants';
import { calculateMatchScore } from '../services/matching';
import {
  Search,
  PlusCircle,
  ShieldCheck,
  Zap,
  MapPin,
  CheckCircle,
  ArrowRight,
  Sparkles,
  Sliders,
  Flame,
  Check,
  Compass
} from 'lucide-react';

export default function Home() {
  const { data, loading, error } = useLoad(async () => {
    const [recent, found, open, claimed, returned] = await Promise.all([
      api.getItems({ limit: 6 }),
      api.getItems({ type: 'found', status: 'open', limit: 100 }),
      ...['open', 'claimed', 'returned'].map((status) => api.getItems({ status, limit: 1 }))
    ]);
    return {
      recentItems: recent.data,
      foundItems: found.data,
      total: recent.meta.total,
      totalOpen: open.meta.total,
      totalClaimed: claimed.meta.total,
      totalReturned: returned.meta.total
    };
  }, []);
  const {
    recentItems = [], foundItems = [], total = 0, totalOpen = 0, totalClaimed = 0, totalReturned = 0
  } = data || {};
  const [quickSearch, setQuickSearch] = useState('');
  const navigate = useNavigate();

  // Interactive Match Simulator State
  const [simCategory, setSimCategory] = useState('Calculator');
  const [simLocation, setSimLocation] = useState('Engineering Block B');
  const [simKeyword, setSimKeyword] = useState('Casio red tape');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (quickSearch.trim()) {
      navigate(`/browse?q=${encodeURIComponent(quickSearch.trim())}`);
    } else {
      navigate('/browse');
    }
  };

  // Interactive Live Matching Calculation
  const simResults = useMemo(() => {
    const dummyLost = {
      type: 'lost',
      category: simCategory,
      location: simLocation,
      date: new Date().toISOString().split('T')[0],
      title: `${simCategory} - ${simKeyword}`,
      description: `Lost near ${simLocation}. Details: ${simKeyword}`
    };

    let bestMatch = null;
    let highestScore = 0;
    let bestBreakdown = [];

    foundItems.forEach((candidate) => {
      const { score, breakdown } = calculateMatchScore(dummyLost, candidate);
      if (score > highestScore) {
        highestScore = score;
        bestMatch = candidate;
        bestBreakdown = breakdown;
      }
    });

    return {
      score: highestScore,
      bestMatch,
      breakdown: bestBreakdown,
      isMatch: highestScore >= 60
    };
  }, [simCategory, simLocation, simKeyword, data]);

  return (
    <div className="home-page">
      {/* Hero Banner with Ambient Liquid Glass */}
      <section className="hero-section">
        <div className="container hero-container">
          <div className="hero-content">
            <div className="hero-badge">
              <Sparkles size={15} />
              <span>Official KNUST Lost & Found Portal · Live Network</span>
            </div>
            <h1 className="hero-title">
              Lost something on campus? <br />
              <span className="text-gradient">FindIt has your back.</span>
            </h1>
            <p className="hero-subtitle">
              The centralized lost-and-found registry connecting students, lecturers, campus security,
              and hall porters across KNUST with AI-driven smart matching.
            </p>

            {/* Hero Quick Search with Liquid Glass Glow */}
            <form onSubmit={handleSearchSubmit} className="hero-search-form">
              <Search size={22} className="hero-search-icon" />
              <input
                type="search"
                className="hero-search-input"
                placeholder="Search lost calculator, ID card, backpack, phone..."
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
              />
              <button type="submit" className="btn btn-primary hero-search-btn">
                Search
              </button>
            </form>

            {/* Quick Action Buttons */}
            <div className="hero-cta-group">
              <Link to="/post?type=lost" className="btn btn-gold hero-cta-btn">
                <PlusCircle size={18} />
                <span>I Lost Something</span>
              </Link>
              <Link to="/post?type=found" className="btn btn-primary hero-cta-btn">
                <CheckCircle size={18} />
                <span>I Found Something</span>
              </Link>
              <Link to="/browse" className="btn btn-secondary hero-cta-btn">
                <span>Browse All Directory ({total})</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Live Stats Bar */}
      <section className="stats-bar-section">
        <div className="container">
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-number">{total}</span>
              <span className="stat-label">Total Logged Items</span>
            </div>
            <div className="stat-card">
              <span className="stat-number stat-open">{totalOpen}</span>
              <span className="stat-label">Open / Unclaimed</span>
            </div>
            <div className="stat-card">
              <span className="stat-number stat-claimed">{totalClaimed}</span>
              <span className="stat-label">Under Verification</span>
            </div>
            <div className="stat-card">
              <span className="stat-number stat-returned">{totalReturned}</span>
              <span className="stat-label">Returned to Students</span>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Live Smart Match Simulator */}
      <section className="container">
        <div className="interactive-simulator-card">
          <div className="simulator-header">
            <div className="simulator-title-group">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <Zap size={20} className="text-gold" />
                <h3>Interactive Smart Match Simulator</h3>
              </div>
              <p>Experience how our real-time 4-signal algorithm automatically matches items across campus.</p>
            </div>

            <div className="live-score-badge">
              <Flame size={20} />
              <span>{simResults.score}% Match Confidence</span>
            </div>
          </div>

          <div className="simulator-controls-grid">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Simulated Category:</label>
              <select
                className="form-control"
                value={simCategory}
                onChange={(e) => setSimCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Simulated Location:</label>
              <select
                className="form-control"
                value={simLocation}
                onChange={(e) => setSimLocation(e.target.value)}
              >
                {LOCATIONS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Distinguishing Keywords:</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. red tape, blue cover, Casio..."
                value={simKeyword}
                onChange={(e) => setSimKeyword(e.target.value)}
              />
            </div>
          </div>

          <div className="simulator-score-breakdown">
            <div className="score-chip">
              <span className="score-chip-val" style={{ color: simResults.score >= 40 ? '#059669' : '#64748b' }}>
                {simResults.score >= 40 ? '+40' : '0'} pts
              </span>
              <span className="score-chip-label">Category Match</span>
            </div>
            <div className="score-chip">
              <span className="score-chip-val" style={{ color: simResults.score >= 65 ? '#059669' : '#64748b' }}>
                {simResults.score >= 65 ? '+25' : '0'} pts
              </span>
              <span className="score-chip-label">Campus Location</span>
            </div>
            <div className="score-chip">
              <span className="score-chip-val" style={{ color: '#059669' }}>+15 pts</span>
              <span className="score-chip-label">Date Proximity (&le;3d)</span>
            </div>
            <div className="score-chip">
              <span className="score-chip-val" style={{ color: '#d97706' }}>
                +{Math.max(0, simResults.score - 80)} pts
              </span>
              <span className="score-chip-label">Keyword Match</span>
            </div>
          </div>

          {simResults.bestMatch && (
            <div style={{ marginTop: '1.25rem', padding: '1rem', background: 'rgba(255, 255, 255, 0.7)', borderRadius: '12px', border: '1px solid rgba(167, 243, 208, 0.8)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#047857', textTransform: 'uppercase' }}>
                  🔥 Best Live Database Match Found:
                </span>
                <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>{simResults.bestMatch.title}</h4>
                <span style={{ fontSize: '0.85rem', color: '#64748b' }}>📍 {simResults.bestMatch.location} · {simResults.bestMatch.category}</span>
              </div>
              <Link to={`/items/${simResults.bestMatch.id}`} className="btn btn-sm btn-primary">
                <span>Inspect Matched Item</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Recent Items Section */}
      <section className="recent-section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Recently Reported Items</h2>
              <p className="section-subtitle">Check recent submissions from libraries, lecture halls, and shuttle stops</p>
            </div>
            <Link to="/browse" className="btn btn-outline btn-sm">
              <span>View Full Directory</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {error ? (
            <div className="alert alert-error">{error.message}</div>
          ) : loading ? (
            <div className="loading-state">Loading campus items...</div>
          ) : recentItems.length === 0 ? (
            <div className="empty-state">No items reported yet.</div>
          ) : (
            <div className="items-grid">
              {recentItems.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How it Works / The KNUST Workflow */}
      <section className="workflow-section">
        <div className="container">
          <div className="text-center mb-4">
            <h2 className="section-title">How KNUST FindIt Works</h2>
            <p className="section-subtitle">Engineered specifically for the university campus ecosystem</p>
          </div>

          <div className="workflow-grid">
            <div className="workflow-step card">
              <div className="step-num">1</div>
              <div className="step-icon-wrap">
                <PlusCircle size={28} className="step-icon" />
              </div>
              <h3 className="step-title">Report Valuables</h3>
              <p className="step-desc">
                Submit details and campus location (e.g. Engineering Block B, Main Library, Unity Hall).
              </p>
            </div>

            <div className="workflow-step card">
              <div className="step-num">2</div>
              <div className="step-icon-wrap">
                <Zap size={28} className="step-icon text-gold" />
              </div>
              <h3 className="step-title">Smart Matching</h3>
              <p className="step-desc">
                Our algorithm scores category, campus location, dates, and keywords to alert matching owners automatically.
              </p>
            </div>

            <div className="workflow-step card">
              <div className="step-num">3</div>
              <div className="step-icon-wrap">
                <ShieldCheck size={28} className="step-icon text-primary" />
              </div>
              <h3 className="step-title">Proof Verification</h3>
              <p className="step-desc">
                Claimants provide private details only the legitimate owner would know (passcodes, sticker marks, scratches).
              </p>
            </div>

            <div className="workflow-step card">
              <div className="step-num">4</div>
              <div className="step-icon-wrap">
                <CheckCircle size={28} className="step-icon text-success" />
              </div>
              <h3 className="step-title">Safe Campus Handover</h3>
              <p className="step-desc">
                Items are safely collected at KNUST Security Directorate or the SRC Welfare Office with valid student ID.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
