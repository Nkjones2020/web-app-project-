import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useItems } from '../context/ItemsContext';
import ItemCard from '../components/ItemCard';
import {
  Search,
  PlusCircle,
  ShieldCheck,
  Zap,
  MapPin,
  CheckCircle,
  ArrowRight,
  Sparkles,
  HelpCircle
} from 'lucide-react';

export default function Home() {
  const { items, loading } = useItems();
  const [quickSearch, setQuickSearch] = useState('');
  const navigate = useNavigate();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (quickSearch.trim()) {
      navigate(`/browse?q=${encodeURIComponent(quickSearch.trim())}`);
    } else {
      navigate('/browse');
    }
  };

  // Stats calculation
  const totalOpen = items.filter((i) => i.status === 'open').length;
  const totalClaimed = items.filter((i) => i.status === 'claimed').length;
  const totalReturned = items.filter((i) => i.status === 'returned').length;
  const recentItems = items.slice(0, 6);

  return (
    <div className="home-page">
      {/* Hero Banner */}
      <section className="hero-section">
        <div className="container hero-container">
          <div className="hero-content">
            <div className="hero-badge">
              <Sparkles size={14} />
              <span>Official KNUST Lost & Found Portal</span>
            </div>
            <h1 className="hero-title">
              Lost something on campus? <br />
              <span className="text-gradient">FindIt has your back.</span>
            </h1>
            <p className="hero-subtitle">
              The centralized lost and found network connecting students, lecturers, campus security,
              and hall porters across KNUST.
            </p>

            {/* Hero Quick Search */}
            <form onSubmit={handleSearchSubmit} className="hero-search-form">
              <Search size={20} className="hero-search-icon" />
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
                <span>Browse All ({items.length})</span>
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
              <span className="stat-number">{items.length}</span>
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

      {/* Recent Items Section */}
      <section className="recent-section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Recently Reported Items</h2>
              <p className="section-subtitle">Check recent submissions from libraries, lecture halls, and shuttle stops</p>
            </div>
            <Link to="/browse" className="btn btn-outline btn-sm">
              <span>View Directory</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {loading ? (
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
            <p className="section-subtitle">Built specifically for the university campus ecosystem</p>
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

