import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLoad } from '../utils/useLoad';
import { NO_PHOTO } from '../utils/constants';
import Pagination from '../components/Pagination';
import SearchBar from '../components/SearchBar';
import { api } from '../services/api';
import {
  Shield,
  Clock,
  CheckCircle,
  XCircle,
  Trash2,
  ExternalLink,
  CheckSquare,
  Users
} from 'lucide-react';

export default function Admin() {
  const { user } = useAuth();
  const [activeAdminTab, setActiveAdminTab] = useState('claims'); // 'claims' | 'items' | 'users'
  const [actionFeedback, setActionFeedback] = useState(null);
  const [adminNoteInput, setAdminNoteInput] = useState({});
  const [claimStatus, setClaimStatus] = useState('pending');
  const [claimPage, setClaimPage] = useState(1);
  const [itemPage, setItemPage] = useState(1);
  const [userPage, setUserPage] = useState(1);
  const [userSearch, setUserSearch] = useState('');

  const statsLoad = useLoad(() => api.getStats(), []);
  const claimsLoad = useLoad(() => api.getClaims({ status: claimStatus, page: claimPage }), [claimStatus, claimPage]);
  const itemsLoad = useLoad(() => api.getItems({ page: itemPage }), [itemPage]);
  const usersLoad = useLoad(() => api.getUsers({ q: userSearch, page: userPage }), [userSearch, userPage]);
  const stats = statsLoad.data;
  const claims = claimsLoad.data?.data || [];
  const items = itemsLoad.data?.data || [];

  const searchUsers = (text) => {
    setUserSearch(text);
    setUserPage(1);
  };

  /** Runs an admin action, shows the result, then refreshes everything it could have changed. */
  const run = async (action, message) => {
    try {
      await action();
      setActionFeedback({ type: 'success', message });
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.message });
    }
    statsLoad.reload();
    claimsLoad.reload();
    itemsLoad.reload();
    usersLoad.reload();
  };

  const handleApproveClaim = (claim) => run(
    () => api.approveClaim(claim.id, adminNoteInput[claim.id]?.trim()),
    'Claim approved. The item is now marked as claimed and everyone involved was notified.'
  );

  const handleRejectClaim = (claim) => run(
    () => api.rejectClaim(claim.id, adminNoteInput[claim.id]?.trim()),
    'Claim rejected and the claimant was notified.'
  );

  const handleMarkReturned = (itemId) => run(
    () => api.setItemStatus(itemId, 'returned'),
    'Item marked as returned to its owner.'
  );

  const handleReopen = (item) => {
    if (!window.confirm(`Reopen "${item.title}"? Any approved claim on it will be withdrawn.`)) return;
    run(() => api.setItemStatus(item.id, 'open'), 'Item reopened.');
  };

  const handleDeleteItem = (itemId) => {
    if (!window.confirm('Delete this listing and all claims on it? This cannot be undone.')) return;
    run(() => api.deleteItem(itemId), 'Item deleted.');
  };

  const handleChangeRole = (target) => {
    const role = target.role === 'admin' ? 'student' : 'admin';
    const question = role === 'admin'
      ? `Make ${target.name} (${target.email}) an admin? They will see all claims and user details.`
      : `Remove admin access from ${target.name}?`;
    if (!window.confirm(question)) return;
    run(() => api.setUserRole(target.id, role), `${target.name} is now ${role === 'admin' ? 'an admin' : 'a student'}.`);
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
          <span className="stat-val stat-open">{stats?.openItems ?? '–'}</span>
          <span className="stat-desc">Active lost & found items</span>
        </div>

        <div className="admin-stat-card card">
          <span className="stat-label">Pending Claims Queue</span>
          <span className="stat-val stat-pending">{stats?.pendingClaims ?? '–'}</span>
          <span className="stat-desc">Awaiting security verification</span>
        </div>

        <div className="admin-stat-card card">
          <span className="stat-label">Claimed (In Progress)</span>
          <span className="stat-val stat-claimed">{stats?.claimedItems ?? '–'}</span>
          <span className="stat-desc">Approved, pending physical pickup</span>
        </div>

        <div className="admin-stat-card card">
          <span className="stat-label">Returned This Semester</span>
          <span className="stat-val stat-returned">{stats?.returnedItems ?? '–'}</span>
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
          <span>Claims Review Queue ({stats?.pendingClaims ?? 0} pending)</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeAdminTab === 'items' ? 'active' : ''}`}
          onClick={() => setActiveAdminTab('items')}
        >
          <CheckSquare size={16} />
          <span>Manage Campus Postings</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeAdminTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveAdminTab('users')}
        >
          <Users size={16} />
          <span>Users ({stats?.users ?? 0})</span>
        </button>
      </div>

      {/* Tab: Claims Review Queue */}
      {activeAdminTab === 'claims' && (
        <div className="claims-queue-section">
          <div className="form-group">
            <label htmlFor="claim-status" className="form-label">Show claims</label>
            <select
              id="claim-status"
              className="form-control"
              value={claimStatus}
              onChange={(e) => { setClaimStatus(e.target.value); setClaimPage(1); }}
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="all">All</option>
            </select>
          </div>
          {claimsLoad.error ? (
            <div className="alert alert-error">{claimsLoad.error.message}</div>
          ) : !claimsLoad.data ? (
            <p>Loading claims queue...</p>
          ) : claims.length === 0 ? (
            <div className="card empty-card">
              <p>No {claimStatus === 'all' ? '' : `${claimStatus} `}claims.</p>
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
                          <img src={claim.item.imageUrl || NO_PHOTO} alt={claim.item.title} className="mini-thumb" />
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
              <Pagination meta={claimsLoad.data.meta} onChange={setClaimPage} />
            </div>
          )}
        </div>
      )}

      {/* Tab: Manage Campus Postings */}
      {activeAdminTab === 'items' && (
        <div className="items-manager-table-card card">
          {itemsLoad.error && <div className="alert alert-error">{itemsLoad.error.message}</div>}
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
                        <img src={it.imageUrl || NO_PHOTO} alt="" className="table-thumb" />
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
                        {(it.status === 'claimed' || (it.status === 'open' && it.type === 'lost')) && (
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => handleMarkReturned(it.id)}
                            title="Mark handover complete"
                          >
                            Mark Returned
                          </button>
                        )}
                        {it.status !== 'open' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => handleReopen(it)}
                            title="Undo: make this item open again and withdraw its approved claim"
                          >
                            Reopen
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
          <Pagination meta={itemsLoad.data?.meta} onChange={setItemPage} />
        </div>
      )}

      {/* Tab: Users */}
      {activeAdminTab === 'users' && (
        <div className="items-manager-table-card card">
          <SearchBar value={userSearch} onChange={searchUsers} placeholder="Search by name or email..." />
          {usersLoad.error && <div className="alert alert-error">{usersLoad.error.message}</div>}
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Index / Staff ID</th>
                  <th>Role</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(usersLoad.data?.data || []).map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.name}</strong></td>
                    <td>{u.email}</td>
                    <td>{u.indexNumber || '–'}</td>
                    <td>
                      <span className={`badge ${u.role === 'admin' ? 'badge-claimed' : 'badge-open'}`}>{u.role}</span>
                    </td>
                    <td>
                      {u.id === user.id ? 'You' : (
                        <button type="button" className="btn btn-sm btn-secondary" onClick={() => handleChangeRole(u)}>
                          {u.role === 'admin' ? 'Remove admin' : 'Make admin'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={usersLoad.data?.meta} onChange={setUserPage} />
        </div>
      )}
    </div>
  );
}

