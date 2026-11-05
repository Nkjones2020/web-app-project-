import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { ShieldCheck, AlertCircle, CheckCircle2, X } from 'lucide-react';

export default function ClaimModal({ item, isOpen, onClose, onClaimSubmitted }) {
  const { user } = useAuth();
  const [proofText, setProofText] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  if (!isOpen || !item) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (proofText.trim().length < 20) {
      setError(`Proof must be at least 20 characters explaining secret details (currently ${proofText.trim().length} chars).`);
      return;
    }

    setSubmitting(true);
    try {
      const newClaim = await api.createClaim({
        itemId: item.id,
        claimantId: user.id,
        proofText: proofText.trim()
      });

      // Send notification to admin
      try {
        await api.createNotification({
          userId: 'u-admin-1',
          type: 'claim',
          title: 'New Ownership Claim Submitted',
          message: `${user.name} submitted a claim on found item "${item.title}".`,
          itemId: item.id
        });
      } catch (e) {
        console.warn('Failed to notify admin:', e);
      }

      setSuccess(true);
      setTimeout(() => {
        if (onClaimSubmitted) onClaimSubmitted(newClaim);
        onClose();
        setSuccess(false);
        setProofText('');
      }, 1500);
    } catch (err) {
      setError(err.message || 'Failed to submit claim.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="claim-modal-title">
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <ShieldCheck size={22} className="modal-title-icon" />
            <h2 id="claim-modal-title">Claim Item Ownership</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="item-summary-box">
            <img src={item.imageUrl} alt={item.title} className="summary-thumb" />
            <div>
              <h4 className="summary-title">{item.title}</h4>
              <span className="summary-loc">{item.location} • Found on {item.date}</span>
            </div>
          </div>

          {success ? (
            <div className="alert alert-success">
              <CheckCircle2 size={20} />
              <div>
                <strong>Claim Submitted Successfully!</strong>
                <p>Campus Security and Welfare committee will review your proof. You'll be notified of collection steps.</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="claim-instruction-box">
                <AlertCircle size={18} className="info-icon" />
                <p>
                  To prevent fraudulent claims, describe <strong>private distinguishing features</strong> that only the real owner knows
                  (e.g., lock screen wallpaper, hidden scratch, serial number digits, sticker markings, or specific folder contents).
                </p>
              </div>

              {error && <div className="alert alert-error">{error}</div>}

              <div className="form-group">
                <label htmlFor="proof-input" className="form-label">
                  Your Detailed Proof of Ownership <span className="req">*</span>
                </label>
                <textarea
                  id="proof-input"
                  rows="4"
                  className="form-control"
                  placeholder="Example: The phone case has a small crack near the volume rocker, and the lockscreen wallpaper shows my golden retriever puppy with a red collar..."
                  value={proofText}
                  onChange={(e) => setProofText(e.target.value)}
                  disabled={submitting}
                  required
                />
                <div className="char-counter">
                  {proofText.trim().length} / 20 characters minimum
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting || proofText.trim().length < 20}
                >
                  {submitting ? 'Submitting...' : 'Submit Claim'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

