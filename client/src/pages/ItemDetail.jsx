import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useItems } from '../context/ItemsContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { findMatchesForItem } from '../services/matching';
import ClaimModal from '../components/ClaimModal';
import ItemCard from '../components/ItemCard';
import {
  MapPin,
  Calendar,
  Tag,
  User,
  ShieldCheck,
  ArrowLeft,
  Share2,
  Sparkles,
  Phone,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

export default function ItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { items, getItem } = useItems();
  const { user, isAuthenticated, isAdmin } = useAuth();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [itemClaims, setItemClaims] = useState([]);

  useEffect(() => {
    async function loadItem() {
      setLoading(true);
      try {
        const found = await api.getItemById(id);
        setItem(found);

        // If user is admin or poster, also fetch claims on this item
        if (isAdmin || (user && found.userId === user.id)) {
          const claims = await api.getClaims({ itemId: id });
          setItemClaims(claims);
        }
      } catch (err) {
        console.error('Failed to load item:', err);
      } finally {
        setLoading(false);
      }
    }
    loadItem();
  }, [id, isAdmin, user]);

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <p>Loading item details...</p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="container py-5 text-center">
        <h2>Item not found</h2>
        <p>The requested campus item record could not be found or has been removed.</p>
        <Link to="/browse" className="btn btn-primary mt-3">
          Back to Directory
        </Link>
      </div>
    );
  }

  const isOwner = user && user.id === item.userId;
  const isFound = item.type === 'found';
  const isOpen = item.status === 'open';
  // Claim button shows only on found items with status open, and never on your own post
  const canClaim = isFound && isOpen && !isOwner;

  // Potential smart matches from the rest of the database
  const smartMatches = findMatchesForItem(item, items, 60);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className="container item-detail-page">
      {/* Back breadcrumb */}
      <div className="detail-breadcrumb">
        <button type="button" className="back-link-btn" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} />
          <span>Back to directory</span>
        </button>
      </div>

      <div className="detail-layout">
        {/* Left media column */}
        <div className="detail-media-column">
          <div className="detail-image-box card">
            <img
              src={item.imageUrl || 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=800&q=80'}
              alt={item.title}
              className="detail-large-img"
            />
            <div className="detail-media-badges">
              <span className={`badge ${item.type === 'lost' ? 'badge-lost' : 'badge-found'}`}>
                {item.type === 'lost' ? 'Lost Item Report' : 'Found Item Record'}
              </span>
              <span className={`badge badge-${item.status}`}>
                Status: {item.status}
              </span>
            </div>
          </div>

          {/* Quick campus safety reminder card */}
          <div className="card safety-card mt-3">
            <div className="safety-header">
              <ShieldCheck size={18} className="safety-icon" />
              <h4>KNUST Handover Policy</h4>
            </div>
            <p className="safety-text">
              High-value items (smartphones, laptops, national documents) are held securely by KNUST Security Services
              or the SRC Welfare desk. Do not meet unknown individuals in secluded areas.
            </p>
          </div>
        </div>

        {/* Right Info Column */}
        <div className="detail-info-column card">
          <div className="detail-header">
            <div className="detail-meta-tags">
              <span className="meta-tag">
                <Tag size={14} />
                {item.category}
              </span>
              <span className="meta-tag">
                <Calendar size={14} />
                Reported: {item.date}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-secondary share-btn"
              onClick={handleShare}
              title="Share item link"
            >
              <Share2 size={14} />
              <span>{copiedLink ? 'Copied!' : 'Share'}</span>
            </button>
          </div>

          <h1 className="detail-title">{item.title}</h1>

          <div className="detail-location-box">
            <MapPin size={18} className="loc-pin" />
            <div>
              <strong>Campus Location:</strong>
              <p>{item.location}</p>
            </div>
          </div>

          <div className="detail-section">
            <h3 className="section-label">Item Description & Identifying Marks</h3>
            <p className="detail-description">{item.description || 'No detailed description provided.'}</p>
          </div>

          <div className="detail-section">
            <h3 className="section-label">Reported By</h3>
            <div className="reporter-card">
              <User size={18} className="reporter-icon" />
              <div>
                <strong>{item.contactName || 'Campus Community Member'}</strong>
                {item.contactPhone && (
                  <p className="reporter-phone">
                    <Phone size={13} /> {item.contactPhone}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Action Area */}
          <div className="detail-actions-area">
            {canClaim && (
              <button
                type="button"
                className="btn btn-primary btn-lg full-width"
                onClick={() => {
                  if (!isAuthenticated) {
                    navigate('/login', { state: { from: window.location.pathname } });
                  } else {
                    setClaimModalOpen(true);
                  }
                }}
              >
                <ShieldCheck size={20} />
                <span>Claim This Item (Prove Ownership)</span>
              </button>
            )}

            {isOwner && (
              <div className="owner-status-box alert alert-info">
                <AlertCircle size={18} />
                <span>You created this {item.type} item posting. You can track claims in your Activity tab.</span>
              </div>
            )}

            {item.status === 'claimed' && (
              <div className="alert alert-warning">
                <AlertCircle size={18} />
                <span>This item has an approved claim and is currently in verification for return.</span>
              </div>
            )}

            {item.status === 'returned' && (
              <div className="alert alert-success">
                <CheckCircle size={18} />
                <span>This item has been successfully reunited with its rightful owner.</span>
              </div>
            )}
          </div>

          {/* If there are existing claims and user is admin or owner */}
          {itemClaims.length > 0 && (
            <div className="detail-claims-list mt-4">
              <h4>Existing Claims ({itemClaims.length})</h4>
              <div className="claims-table-wrap">
                {itemClaims.map((claim) => (
                  <div key={claim.id} className="claim-snippet-row">
                    <span className={`badge badge-${claim.status}`}>{claim.status}</span>
                    <span className="claim-snippet-proof">"{claim.proofText.substring(0, 60)}..."</span>
                    <span className="claim-snippet-date">{new Date(claim.createdAt).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Smart Matches Section */}
      {smartMatches.length > 0 && (
        <section className="smart-matches-section mt-5">
          <div className="section-header">
            <div className="smart-match-heading">
              <Sparkles size={20} className="text-gold" />
              <h2>AI Smart Matches ({smartMatches.length})</h2>
            </div>
            <span className="smart-match-sub">
              Cross-referenced by category, location, proximity date, and keywords
            </span>
          </div>

          <div className="items-grid">
            {smartMatches.slice(0, 3).map((match) => (
              <div key={match.item.id} className="smart-match-card-wrap">
                <div className="match-confidence-ribbon">
                  <Sparkles size={12} />
                  <span>{match.score}% Match Score</span>
                </div>
                <ItemCard item={match.item} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Claim Form Modal */}
      <ClaimModal
        item={item}
        isOpen={claimModalOpen}
        onClose={() => setClaimModalOpen(false)}
        onClaimSubmitted={() => {
          // Re-fetch item to see updated status
          api.getItemById(id).then(setItem);
        }}
      />
    </div>
  );
}

