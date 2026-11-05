import React, { useState, useEffect } from 'react';
import { useItems } from '../context/ItemsContext';
import { api } from '../services/api';
import {
  Shield,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Trash2,
  ExternalLink,
  Eye,
  CheckSquare,
  Sparkles
} from 'lucide-react';

export default function Admin() {
  const { items, refreshItems, updateItemStatus, removeItem } = useItems();
  const [claims, setClaims] = useState([]);
  const [loadingClaims, setLoadingClaims] = useState(true);
  const [activeAdminTab, setActiveAdminTab] = useState('claims'); // 'claims' | 'items' | 'reset'
  const [actionFeedback, setActionFeedback] = useState(null);
  const [adminNoteInput, setAdminNoteInput] = useState({});

  const loadClaims = async () => {
    setLoadingClaims(true);
    try {
      const data = await api.getClaims();
      setClaims(data || []);
    } catch (err) {
      console.error('Failed to load claims:', err);
    } finally {
      setLoadingClaims(false);
    }
  };

  useEffect(() => {
    loadClaims();
  }, []);

  // Stats
  const openCount = items.filter((i) => i.status === 'open').length;
  const pendingClaimsCount = claims.filter((c) => c.status === 'pending').length;
  const claimedCount = items.filter((i) => i.status === 'claimed').length;
  const returnedCount = items.filter((i) => i.status === 'returned').length;

  const handleApproveClaim = async (claim) => {
    const note = adminNoteInput[claim.id] || 'Verified with student portal registration. Ready for collection.';
    try {
      // 1. Update claim to approved
      await api.updateClaim(claim.id, {
        status: 'approved',
        resolvedAt: new Date().toISOString(),
        adminNotes: note
      });

      // 2. Mark item as claimed
      await updateItemStatus(claim.itemId, 'claimed');

      // 3. Auto-reject other pending claims on this same item
      const siblingClaims = claims.filter(
        (c) => c.itemId === claim.itemId && c.id !== claim.id && c.status === 'pending'
      );
      for (const sib of siblingClaims) {
        await api.updateClaim(sib.id, {
          status: 'rejected',
          resolvedAt: new Date().toISOString(),
          adminNotes: 'Another claimant provided confirmed matching proof.'
        });
      }

      // 4. Send notification to claimant
      await api.createNotification({
        userId: claim.claimantId,
        type: 'claim',
        title: 'Ownership Claim Approved!',
        message: `Your claim for "${claim.item?.title || 'your item'}" has been verified. Present your student ID for pickup.`,
        itemId: claim.itemId
      });

      setActionFeedback({ type: 'success', message: `Claim approved successfully. Item status set to 'claimed'.` });
      loadClaims();
      refreshItems();
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.message || 'Approval failed.' });
    }
  };

  const handleRejectClaim = async (claim) => {
    const note = adminNoteInput[claim.id] || 'Proof details did not sufficiently match physical item characteristics.';
    try {
      await api.updateClaim(claim.id, {
        status: 'rejected',
        resolvedAt: new Date().toISOString(),
        adminNotes: note
      });

      await api.createNotification({
        userId: claim.claimantId,
        type: 'claim',
        title: 'Claim Update: Insufficient Proof',
        message: `Your claim for "${claim.item?.title || 'the item'}" could not be confirmed.`,
        itemId: claim.itemId
      });

      setActionFeedback({ type: 'info', message: 'Claim marked as rejected.' });
      loadClaims();
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.message || 'Rejection failed.' });
    }
  };

  const handleMarkReturned = async (itemId) => {
    try {
      await updateItemStatus(itemId, 'returned');
      setActionFeedback({ type: 'success', message: 'Item marked as returned to student.' });
    } catch (err) {
      setActionFeedback({ type: 'error', message: 'Failed to update item.' });
    }
  };

  const handleDeleteItem = async (itemId) => {
    if (!window.confirm('Are you sure you want to delete this listing from the campus directory?')) {
      return;
    }
    try {
      await removeItem(itemId);
      setActionFeedback({ type: 'info', message: 'Item removed from database.' });
    } catch (err) {
      setActionFeedback({ type: 'error', message: 'Failed to delete item.' });
    }
  };

  const handleResetData = async () => {
    if (!window.confirm('Reset database to clean initial seed dataset? This will restore 20 campus items and default claims.')) {
      return;
    }
    try {
      await api.resetData();
      setActionFeedback({ type: 'success', message: 'Database reset to original seed data successfully!' });
      refreshItems();
      loadClaims();
    } catch (err) {
      setActionFeedback({ type: 'error', message: 'Failed to reset data.' });
    }
  };

  return (
    <div className="container admin-page">
      <div className="admin-header">
        <div>
          <div className="admin-badge">
            <Shield size={16} />
            <span>KNUST Security & Welfare Administrative Portal</span>
          </div>
          <h1 className="page-heading">Campus Operations Dashboard</h1>
          <p className="page-subheading">
            Review ownership claims, verify claimant evidence, manage active postings, and confirm handovers.
          </p>
        </div>

        <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetData} title="Reset demo seed data">
          <RotateCcw size={14} />
          <span>Reset Demo Seeds</span>
        </button>
      </div>

      {actionFeedback && (
        <div className={`alert alert-${actionFeedback.type} dismissible`}>
          <span>{actionFeedback.message}</span>
          <button type="button" className="text-btn" onClick={() => setActionFeedback(null)}>
            ✕
          </button>
        </div>
      )}

      {/* Stats Cards Row */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card card">
          <span className="stat-label">Open / Unclaimed</span>
          <span className="stat-val stat-open">{openCount}</span>
          <span className="stat-desc">Active lost & found items</span>
        </div>

        <div className="admin-stat-card card">
          <span className="stat-label">Pending Claims Queue</span>
          <span className="stat-val stat-pending">{pendingClaimsCount}</span>
          <span className="stat-desc">Awaiting security verification</span>
        </div>

        <div className="admin-stat-card card">
          <span className="stat-label">Claimed (In Progress)</span>
          <span className="stat-val stat-claimed">{claimedCount}</span>
          <span className="stat-desc">Approved, pending physical pickup</span>
        </div>

        <div className="admin-stat-card card">
          <span className="stat-label">Returned This Semester</span>
          <span className="stat-val stat-returned">{returnedCount}</span>
          <span className="stat-desc">Successfully reunited with owners</span>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="admin-nav-tabs">
        <button
          type="button"
          className={`tab-btn ${activeAdminTab === 'claims' ? 'active' : ''}`}
          onClick={() => setActiveAdminTab('claims')}
        >
          <Clock size={16} />
          <span>Claims Review Queue ({pendingClaimsCount} pending)</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeAdminTab === 'items' ? 'active' : ''}`}
          onClick={() => setActiveAdminTab('items')}
        >
          <CheckSquare size={16} />
          <span>Manage Campus Postings ({items.length})</span>
        </button>
      </div>

      {/* Tab: Claims Review Queue */}
      {activeAdminTab === 'claims' && (
        <div className="claims-queue-section">
          {loadingClaims ? (
            <p>Loading claims queue...</p>
          ) : claims.length === 0 ? (
            <div className="card empty-card">
              <p>No claims submitted yet.</p>
            </div>
          ) : (
            <div className="claims-queue-list">
              {claims.map((claim) => (
                <div key={claim.id} className={`admin-claim-card card ${claim.status === 'pending' ? 'highlight-pending' : ''}`}>
                  <div className="claim-header-row">
                    <div className="claim-id-info">
                      <span className={`badge badge-${claim.status}`}>Status: {claim.status}</span>
                      <span className="claim-timestamp">
                        Filed: {new Date(claim.createdAt).toLocaleDateString()} at{' '}
                        {new Date(claim.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {claim.item && (
                      <a href={`/items/${claim.item.id}`} target="_blank" rel="noreferrer" className="claim-item-quicklink">
                        <span>Inspect Listing</span>
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>

                  {/* Side-by-side: Item vs Claimant's Secret Proof */}
                  <div className="side-by-side-comparison">
                    {/* Item Box */}
                    <div className="comp-item-box">
                      <span className="comp-label">Found Item Record</span>
                      {claim.item ? (
                        <div className="item-mini-card">
                          <img src={claim.item.imageUrl} alt={claim.item.title} className="mini-thumb" />
                          <div>
                            <h4>{claim.item.title}</h4>
                            <p className="item-meta-sub">{claim.item.category} • {claim.item.location}</p>
                            <p className="item-desc-quote">"{claim.item.description}"</p>
                          </div>
                        </div>
                      ) : (
                        <p className="text-muted">Item #{claim.itemId}</p>
                      )}
                    </div>

                    {/* Claimant Proof Box */}
                    <div className="comp-proof-box">
                      <span className="comp-label">Claimant Verification Proof</span>
                      <div className="claimant-meta">
                        <strong>Claimant ID:</strong> {claim.claimant?.name || claim.claimantId}
                        {claim.claimant?.department && <span> ({claim.claimant.department})</span>}
                      </div>
                      <div className="claim-proof-content">
                        "{claim.proofText}"
                      </div>

                      {claim.adminNotes && (
                        <div className="existing-admin-note">
                          <strong>Admin Note:</strong> {claim.adminNotes}
                        </div>
                      )}

                      {/* Admin Resolution Input & Actions */}
                      {claim.status === 'pending' && (
                        <div className="admin-decision-box">
                          <input
                            type="text"
                            className="form-control"
                            placeholder="Add resolution notes (e.g. Verified with student ID; serial matches)..."
                            value={adminNoteInput[claim.id] || ''}
                            onChange={(e) =>
                              setAdminNoteInput({ ...adminNoteInput, [claim.id]: e.target.value })
                            }
                          />

                          <div className="decision-buttons-row">
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              onClick={() => handleApproveClaim(claim)}
                            >
                              <CheckCircle size={15} />
                              <span>Approve Claim</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => handleRejectClaim(claim)}
                            >
                              <XCircle size={15} />
                              <span>Reject Claim</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab: Manage Campus Postings */}
      {activeAdminTab === 'items' && (
        <div className="items-manager-table-card card">
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id}>
                    <td>
                      <div className="table-item-cell">
                        <img src={it.imageUrl} alt="" className="table-thumb" />
                        <div>
                          <strong>{it.title}</strong>
                          <span className="table-sub">{it.contactName}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${it.type === 'lost' ? 'badge-lost' : 'badge-found'}`}>
                        {it.type}
                      </span>
                    </td>
                    <td>{it.category}</td>
                    <td>{it.location}</td>
                    <td>{it.date}</td>
                    <td>
                      <span className={`badge badge-${it.status}`}>{it.status}</span>
                    </td>
                    <td>
                      <div className="table-actions">
                        {it.status !== 'returned' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => handleMarkReturned(it.id)}
                            title="Mark handover complete"
                          >
                            Mark Returned
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm btn-danger btn-icon-only"
                          onClick={() => handleDeleteItem(it.id)}
                          title="Remove item"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

