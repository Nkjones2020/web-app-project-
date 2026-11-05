import React from 'react';
import { CATEGORIES, LOCATIONS, ITEM_STATUSES } from '../utils/constants';
import { Filter, RotateCcw } from 'lucide-react';

export default function FilterPanel({ filters, onFilterChange, onReset }) {
  const handleChange = (field, value) => {
    onFilterChange({ ...filters, [field]: value });
  };

  const hasActiveFilters =
    filters.type !== 'all' ||
    filters.category !== 'all' ||
    filters.location !== 'all' ||
    filters.status !== 'all';

  return (
    <aside className="filter-panel card" aria-label="Item Filter Controls">
      <div className="filter-header">
        <div className="filter-title">
          <Filter size={18} />
          <h3>Filter Directory</h3>
        </div>
        {hasActiveFilters && (
          <button type="button" className="btn-reset-filters" onClick={onReset} title="Reset filters">
            <RotateCcw size={14} />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div className="filter-groups">
        {/* Item Type (Lost vs Found) */}
        <div className="filter-group">
          <label className="form-label">Report Type</label>
          <div className="type-toggle-group">
            <button
              type="button"
              className={`type-toggle-btn ${filters.type === 'all' ? 'active' : ''}`}
              onClick={() => handleChange('type', 'all')}
            >
              All
            </button>
            <button
              type="button"
              className={`type-toggle-btn ${filters.type === 'lost' ? 'active' : ''}`}
              onClick={() => handleChange('type', 'lost')}
            >
              Lost
            </button>
            <button
              type="button"
              className={`type-toggle-btn ${filters.type === 'found' ? 'active' : ''}`}
              onClick={() => handleChange('type', 'found')}
            >
              Found
            </button>
          </div>
        </div>

        {/* Category */}
        <div className="filter-group">
          <label htmlFor="filter-category" className="form-label">
            Category
          </label>
          <select
            id="filter-category"
            className="form-control"
            value={filters.category || 'all'}
            onChange={(e) => handleChange('category', e.target.value)}
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Campus Location */}
        <div className="filter-group">
          <label htmlFor="filter-location" className="form-label">
            Campus Location
          </label>
          <select
            id="filter-location"
            className="form-control"
            value={filters.location || 'all'}
            onChange={(e) => handleChange('location', e.target.value)}
          >
            <option value="all">All Campus Locations</option>
            {LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        {/* Status */}
        <div className="filter-group">
          <label htmlFor="filter-status" className="form-label">
            Status
          </label>
          <select
            id="filter-status"
            className="form-control"
            value={filters.status || 'all'}
            onChange={(e) => handleChange('status', e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value={ITEM_STATUSES.OPEN}>Open (Unclaimed)</option>
            <option value={ITEM_STATUSES.CLAIMED}>Claimed (In Verification)</option>
            <option value={ITEM_STATUSES.RETURNED}>Returned to Owner</option>
          </select>
        </div>
      </div>
    </aside>
  );
}

