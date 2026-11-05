import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useItems } from '../context/ItemsContext';
import { CATEGORIES, LOCATIONS } from '../utils/constants';
import { compressImage } from '../utils/imageCompressor';
import {
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Tag,
  MapPin,
  Calendar,
  Sparkles
} from 'lucide-react';

export default function PostItem() {
  const [searchParams] = useSearchParams();
  const initialType = searchParams.get('type') === 'found' ? 'found' : 'lost';

  const { user } = useAuth();
  const { addItem } = useItems();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    type: initialType,
    title: '',
    category: '',
    location: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
    contactName: user?.name || '',
    contactPhone: user?.phone || '',
    imageUrl: ''
  });

  const [imagePreview, setImagePreview] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [matchAlert, setMatchAlert] = useState(null);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    // Validate size before compression
    if (file.size > 8 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, image: 'File size too large. Please select an image under 8MB.' }));
      return;
    }

    setCompressing(true);
    setErrors((prev) => ({ ...prev, image: '' }));
    try {
      // Compress to max 800px & under 150KB
      const compressedDataUrl = await compressImage(file, 800, 800, 0.7);
      setImagePreview(compressedDataUrl);
      setFormData((prev) => ({ ...prev, imageUrl: compressedDataUrl }));
    } catch (err) {
      setErrors((prev) => ({ ...prev, image: 'Failed to process image. Please try another file.' }));
    } finally {
      setCompressing(false);
    }
  };

  const validate = () => {
    const errs = {};
    if (!formData.title.trim()) {
      errs.title = 'Please enter an item title.';
    } else if (formData.title.trim().length < 5) {
      errs.title = 'Title must be at least 5 characters long.';
    }

    if (!formData.category) {
      errs.category = 'Please choose a category from the dropdown.';
    }

    if (!formData.location) {
      errs.location = 'Please select the exact campus location.';
    }

    if (!formData.date) {
      errs.date = 'Please specify the date.';
    }

    if (!formData.contactName.trim()) {
      errs.contactName = 'Please enter your name.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        userId: user?.id || 'u-guest',
        status: 'open',
        createdAt: new Date().toISOString()
      };

      const result = await addItem(payload);

      // Check if smart matches were found
      if (result.matches && result.matches.length > 0) {
        setMatchAlert(result.matches[0]);
        setTimeout(() => {
          navigate(`/items/${result.item.id}`);
        }, 3000);
      } else {
        navigate(`/items/${result.item.id}`);
      }
    } catch (err) {
      setErrors((prev) => ({ ...prev, submit: err.message || 'Failed to submit post.' }));
      setSubmitting(false);
    }
  };

  return (
    <div className="container post-page">
      <div className="post-form-card card">
        <div className="post-header">
          <h1 className="page-heading">Report a Campus Item</h1>
          <p className="page-subheading">
            Submit a lost or found report to notify the KNUST student body, hall porters, and security.
          </p>
        </div>

        {matchAlert && (
          <div className="alert alert-success match-toast">
            <Sparkles size={20} className="text-gold" />
            <div>
              <strong>Instant Smart Match Found! ({matchAlert.score}% score)</strong>
              <p>A matching item "{matchAlert.item.title}" was located at {matchAlert.item.location}. Redirecting...</p>
            </div>
          </div>
        )}

        {errors.submit && <div className="alert alert-error">{errors.submit}</div>}

        <form onSubmit={handleSubmit} noValidate>
          {/* Lost vs Found Segment Toggle */}
          <div className="form-group">
            <label className="form-label">Report Category Type <span className="req">*</span></label>
            <div className="post-type-toggle">
              <button
                type="button"
                className={`post-toggle-btn ${formData.type === 'lost' ? 'active lost' : ''}`}
                onClick={() => handleInputChange('type', 'lost')}
              >
                I Lost This Item
              </button>
              <button
                type="button"
                className={`post-toggle-btn ${formData.type === 'found' ? 'active found' : ''}`}
                onClick={() => handleInputChange('type', 'found')}
              >
                I Found This Item
              </button>
            </div>
          </div>

          {/* Title */}
          <div className="form-group">
            <label htmlFor="item-title" className="form-label">
              Item Title / Name <span className="req">*</span>
            </label>
            <input
              id="item-title"
              type="text"
              className="form-control"
              placeholder="e.g. Casio fx-991EX Scientific Calculator, KNUST Student ID Card, iPhone 13"
              value={formData.title}
              onChange={(e) => handleInputChange('title', e.target.value)}
              aria-invalid={!!errors.title}
            />
            {errors.title && <div className="form-error">{errors.title}</div>}
          </div>

          {/* Two Column Row: Category & Campus Location */}
          <div className="form-row">
            <div className="form-group flex-1">
              <label htmlFor="item-category" className="form-label">
                Category <span className="req">*</span>
              </label>
              <select
                id="item-category"
                className="form-control"
                value={formData.category}
                onChange={(e) => handleInputChange('category', e.target.value)}
              >
                <option value="">Select Category</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && <div className="form-error">{errors.category}</div>}
            </div>

            <div className="form-group flex-1">
              <label htmlFor="item-location" className="form-label">
                Campus Location <span className="req">*</span>
              </label>
              <select
                id="item-location"
                className="form-control"
                value={formData.location}
                onChange={(e) => handleInputChange('location', e.target.value)}
              >
                <option value="">Select KNUST Location</option>
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
              {errors.location && <div className="form-error">{errors.location}</div>}
            </div>
          </div>

          {/* Date */}
          <div className="form-group">
            <label htmlFor="item-date" className="form-label">
              Date {formData.type === 'lost' ? 'Lost' : 'Found'} <span className="req">*</span>
            </label>
            <input
              id="item-date"
              type="date"
              className="form-control"
              value={formData.date}
              max={new Date().toISOString().split('T')[0]}
              onChange={(e) => handleInputChange('date', e.target.value)}
            />
            {errors.date && <div className="form-error">{errors.date}</div>}
          </div>

          {/* Description */}
          <div className="form-group">
            <label htmlFor="item-desc" className="form-label">
              Detailed Description & Distinguishing Marks
            </label>
            <textarea
              id="item-desc"
              rows="4"
              className="form-control"
              placeholder="Include color, model, stickers, cracks, room number, or notes. Do NOT include secret passcodes if posting found item!"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
            />
          </div>

          {/* Photo Upload with Client-Side Compression */}
          <div className="form-group">
            <label className="form-label">Item Photo (Automatically compressed to under 150KB)</label>
            <div className="image-upload-zone">
              <input
                id="item-photo-upload"
                type="file"
                accept="image/*"
                className="file-input-hidden"
                onChange={handleImageChange}
              />
              <label htmlFor="item-photo-upload" className="upload-label">
                {compressing ? (
                  <div className="upload-placeholder">Compressing photo...</div>
                ) : imagePreview ? (
                  <div className="preview-wrap">
                    <img src={imagePreview} alt="Upload preview" className="upload-preview-img" />
                    <span className="replace-text">Click to replace photo</span>
                  </div>
                ) : (
                  <div className="upload-placeholder">
                    <UploadCloud size={36} className="upload-icon" />
                    <span>Click to browse photo from phone or computer</span>
                    <small>Auto-resized & compressed for fast low-bandwidth loading</small>
                  </div>
                )}
              </label>
            </div>
            {errors.image && <div className="form-error">{errors.image}</div>}
          </div>

          {/* Contact Details */}
          <div className="contact-details-box">
            <h4 className="box-title">Reporter Contact Info</h4>
            <div className="form-row">
              <div className="form-group flex-1">
                <label htmlFor="contact-name" className="form-label">Your Full Name <span className="req">*</span></label>
                <input
                  id="contact-name"
                  type="text"
                  className="form-control"
                  value={formData.contactName}
                  onChange={(e) => handleInputChange('contactName', e.target.value)}
                />
                {errors.contactName && <div className="form-error">{errors.contactName}</div>}
              </div>

              <div className="form-group flex-1">
                <label htmlFor="contact-phone" className="form-label">Phone / WhatsApp</label>
                <input
                  id="contact-phone"
                  type="tel"
                  className="form-control"
                  placeholder="+233 24 123 4567"
                  value={formData.contactPhone}
                  onChange={(e) => handleInputChange('contactPhone', e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="form-submit-row">
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={submitting || compressing}
            >
              {submitting ? 'Submitting to Directory...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

