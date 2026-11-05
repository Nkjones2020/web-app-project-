import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useItems } from '../context/ItemsContext';
import { api } from '../services/api';
import { findMatchesForItem } from '../services/matching';
import ItemCard from '../components/ItemCard';
import {
  FileText,
  ShieldCheck,
  Sparkles,
  Calendar,
  MapPin,
  Clock,
  CheckCircle,
  XCircle,
  ExternalLink
} from 'lucide-react';

export default function MyActivity() {
  const { user } = useAuth();
  const { items, updateItemStatus } = useItems();
  const [activeTab, setActiveTab] = useState('posts');
  const [claims, setClaims] = useState([]);
  const [loadingClaims, setLoadingClaims] = useState(false);

  useEffect(() => {
    async function loadUserClaims() {
      if (!user?.id) return;
      setLoadingClaims(true);
      try {
        const userClaims = await api.getClaims({ claimantId: user.id });
        setClaims(userClaims);
      } catch (err) {
        console.error('Failed to load user claims:', err);
      } finally {
        setLoadingClaims(false);
      }
    }
    loadUserClaims();
  }, [user?.id]);

  // Items posted by user
  const userItems = useMemo(() => {
    if (!user?.id) return [];
    return items.filter((i) => i.userId === user.id);
  }, [items, user?.id]);

  // Compute smart matches for all open posts of this user
  const smartMatches = useMemo(() => {
    if (!user?.id) return [];
    const openPosts = userItems.filter((i) => i.status === 'open');
    const allMatches = [];

    openPosts.forEach((post) => {
      const matches = findMatchesForItem(post, items, 60);
      matches.forEach((m) => {
        allMatches.push({
          sourcePost: post,
          targetItem: m.item,
          score: m.score,
          breakdown: m.breakdown
        });
      });
    });

    return allMatches.sort((a, b) => b.score - a.score);
  }, [userItems, items, user?.id]);

  return (
    <div className="container activity-page">
      <div className="activity-header">
        <div>
          <h1 className="page-heading">My Campus Activity</h1>
          <p className="page-subheading">Track your reported items, submitted ownership claims, and automated smart matches.</p>
        </div>
        <div className="user-profile-badge card">
          <div className="profile-badge-avatar">
            {user?.name ? user.name.charAt(0) : 'U'}
          </div>
          <div>
            <strong>{user?.name}</strong>
            <span className="profile-badge-role">{user?.hall || user?.department || user?.role}</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="activity-tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'posts' ? 'active' : ''}`}
          onClick={() => setActiveTab('posts')}
        >
          <FileText size={18} />
          <span>My Reported Items ({userItems.length})</span>
        </button>

        <button
          type="button"
          className={`tab-btn ${activeTab === 'claims' ? 'active' : ''}`}
          onClick={() => setActiveTab('claims')}
        >
          <ShieldCheck size={18} />
          <span>My Claims ({claims.length})</span>
        </button>

        <button
          type="button"
          className={`tab-btn ${activeTab === 'matches' ? 'active' : ''}`}
          onClick={() => setActiveTab('matches')}
        >
          <Sparkles size={18} />
          <span>Smart Matches ({smartMatches.length})</span>
        </button>
      </div>

      {/* Tab 1: User's Posts */}
      {activeTab === 'posts' && (
        <div className="tab-content">
          {userItems.length === 0 ? (
            <div className="empty-card card">
              <h3>No items reported yet</h3>
              <p>Misplaced a calculator or found an ID card? Create a posting to let campus know.</p>
              <Link to="/post" className="btn btn-primary mt-3">
                Post an Item
              </Link>
            </div>
          ) : (
            <div className="items-grid">
              {userItems.map((item) => (
                <div key={item.id} className="user-post-card card">
                  <ItemCard item={item} />
                  <div className="user-post-actions">
                    {item.status === 'open' && (
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => updateItemStatus(item.id, 'returned')}
                      >
                        <CheckCircle size={14} />
                        <span>Mark as Returned</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: User's Claims */}
      {activeTab === 'claims' && (
        <div className="tab-content">
          {loadingClaims ? (
            <p>Loading your claim history...</p>
          ) : claims.length === 0 ? (
            <div className="empty-card card">
              <h3>No claims filed</h3>
              <p>When you see your lost item in the found directory, submit a claim with your proof to retrieve it.</p>
              <Link to="/browse?type=found" className="btn btn-primary mt-3">
                Browse Found Items
              </Link>
            </div>
          ) : (
            <div className="claims-list-grid">
              {claims.map((claim) => (
                <div key={claim.id} className="claim-card card">
                  <div className="claim-card-header">
                    <div>
                      <span className={`badge badge-${claim.status}`}>
                        {claim.status === 'pending' && <Clock size={12} />}
                        {claim.status === 'approved' && <CheckCircle size={12} />}
                        {claim.status === 'rejected' && <XCircle size={12} />}
                        <span>Claim {claim.status}</span>
                      </span>
                      <span className="claim-date">
                        Submitted: {new Date(claim.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    {claim.item && (
                      <Link to={`/items/${claim.item.id}`} className="view-item-link">
                        <span>View Item</span>
                        <ExternalLink size={14} />
                      </Link>
                    )}
                  </div>

                  <div className="claim-item-details">
                    <h3 className="claim-item-title">{claim.item?.title || `Item #${claim.itemId}`}</h3>
                    <p className="claim-item-loc">
                      <MapPin size={14} /> {claim.item?.location} • Category: {claim.item?.category}
                    </p>
                  </div>

                  <div className="claim-proof-box">
                    <strong>Your Submitted Proof:</strong>
                    <p className="proof-text">{claim.proofText}</p>
                  </div>

                  {claim.adminNotes && (
                    <div className="claim-admin-feedback">
                      <strong>Admin Resolution Note:</strong>
                      <p>{claim.adminNotes}</p>
                    </div>
                  )}

                  {claim.status === 'approved' && (
                    <div className="pickup-notice alert alert-success">
                      <strong>Collection Instructions:</strong>
                      <p>
                        Present your KNUST Student ID Card at the Main Library circulation desk or Security Directorate
                        to collect this item.
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Smart Matches */}
      {activeTab === 'matches' && (
        <div className="tab-content">
          {smartMatches.length === 0 ? (
            <div className="empty-card card">
              <Sparkles size={32} className="empty-icon text-gold" />
              <h3>No Smart Matches at this time</h3>
              <p>
                Our algorithm continuously compares your open items against newly posted items across campus.
                You'll receive a notification as soon as a high-confidence match is detected.
              </p>
            </div>
          ) : (
            <div className="smart-match-comparison-list">
              {smartMatches.map((match, idx) => (
                <div key={idx} className="match-comparison-card card">
                  <div className="match-banner">
                    <div className="match-score-pill">
                      <Sparkles size={16} />
                      <strong>{match.score}% Confidence Match</strong>
                    </div>
                    <span className="match-explanation">
                      Matching your {match.sourcePost.type} report "{match.sourcePost.title}"
                    </span>
                  </div>

                  <div className="comparison-columns">
                    <div className="comparison-col">
                      <span className="col-label">Your Report ({match.sourcePost.type})</span>
                      <h4>{match.sourcePost.title}</h4>
                      <p><MapPin size={13} /> {match.sourcePost.location}</p>
                      <p><Calendar size={13} /> Date: {match.sourcePost.date}</p>
                    </div>

                    <div className="comparison-divider">VS</div>

                    <div className="comparison-col">
                      <span className="col-label">Matched Item ({match.targetItem.type})</span>
                      <h4>{match.targetItem.title}</h4>
                      <p><MapPin size={13} /> {match.targetItem.location}</p>
                      <p><Calendar size={13} /> Date: {match.targetItem.date}</p>
                      <Link to={`/items/${match.targetItem.id}`} className="btn btn-sm btn-primary mt-2">
                        Inspect Matched Item
                      </Link>
                    </div>
                  </div>

                  <div className="match-breakdown-details">
                    <span className="breakdown-title">Match Signals:</span>
                    <div className="signals-chips">
                      {match.breakdown.map((b, bIdx) => (
                        <span key={bIdx} className="signal-chip">
                          ✓ {b.label} (+{b.points} pts)
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

