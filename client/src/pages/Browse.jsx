import React, { useState, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import { useLoad } from '../utils/useLoad';
import Pagination from '../components/Pagination';
import ItemCard from '../components/ItemCard';
import SearchBar from '../components/SearchBar';
import FilterPanel from '../components/FilterPanel';
import { CATEGORIES } from '../utils/constants';
import { SlidersHorizontal, PlusCircle } from 'lucide-react';

const ITEMS_PER_PAGE = 12;

export default function Browse() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Read state from URL search params
  const currentSearch = searchParams.get('q') || '';
  const currentType = searchParams.get('type') || 'all';
  const currentCategory = searchParams.get('category') || 'all';
  const currentLocation = searchParams.get('location') || 'all';
  const currentStatus = searchParams.get('status') || 'all';
  const currentPage = Math.max(1, parseInt(searchParams.get('page'), 10) || 1);

  const filters = useMemo(() => ({
    q: currentSearch,
    type: currentType,
    category: currentCategory,
    location: currentLocation,
    status: currentStatus
  }), [currentSearch, currentType, currentCategory, currentLocation, currentStatus]);

  const updateFilters = (newFilters) => {
    const params = new URLSearchParams();
    if (newFilters.q) params.set('q', newFilters.q);
    if (newFilters.type && newFilters.type !== 'all') params.set('type', newFilters.type);
    if (newFilters.category && newFilters.category !== 'all') params.set('category', newFilters.category);
    if (newFilters.location && newFilters.location !== 'all') params.set('location', newFilters.location);
    if (newFilters.status && newFilters.status !== 'all') params.set('status', newFilters.status);
    params.set('page', '1'); // reset to page 1 on filter change
    setSearchParams(params);
  };

  const handleResetFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const handlePageChange = (newPage) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', String(newPage));
    setSearchParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const { data: result, loading, error } = useLoad(
    () => api.getItems({ ...filters, page: currentPage, limit: ITEMS_PER_PAGE }),
    [filters, currentPage]
  );
  const items = result?.data || [];
  const total = result?.meta.total || 0;

  return (
    <div className="browse-page container">
      {/* Header / Search Controls */}
      <div className="browse-header">
        <div>
          <h1 className="page-heading">Campus Item Directory</h1>
          <p className="page-subheading">
            Showing {total} {total === 1 ? 'item' : 'items'} matching current filters
          </p>
        </div>

        <div className="browse-top-actions">
          <button
            type="button"
            className="btn btn-secondary mobile-only"
            onClick={() => setShowMobileFilters(!showMobileFilters)}
          >
            <SlidersHorizontal size={16} />
            <span>Filters</span>
          </button>
          <Link to="/post" className="btn btn-primary">
            <PlusCircle size={16} />
            <span>Post Item</span>
          </Link>
        </div>
      </div>

      <div className="browse-search-row">
        <SearchBar
          value={filters.q}
          onChange={(text) => updateFilters({ ...filters, q: text })}
          placeholder="Filter by keyword (e.g., calculator, card, phone, bag, keys)..."
        />
      </div>

      {/* Quick Category Chips */}
      <div className="category-chips-bar">
        <button
          type="button"
          className={`chip-btn ${filters.category === 'all' ? 'active' : ''}`}
          onClick={() => updateFilters({ ...filters, category: 'all' })}
        >
          All Categories
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`chip-btn ${filters.category === cat ? 'active' : ''}`}
            onClick={() => updateFilters({ ...filters, category: cat })}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Main Browse Layout (Sidebar + Results) */}
      <div className="browse-layout">
        <div className={`browse-sidebar ${showMobileFilters ? 'show-mobile' : ''}`}>
          <FilterPanel
            filters={filters}
            onFilterChange={updateFilters}
            onReset={handleResetFilters}
          />
        </div>

        <main className="browse-results">
          {error && <div className="alert alert-error">{error.message}</div>}

          {error ? null : loading && !result ? (
            <div className="loading-card card">
              <p>Fetching campus items from database...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="empty-results card">
              <div className="empty-icon-box">🔍</div>
              <h3>No items match your filters</h3>
              <p>Try widening your search terms, changing the campus location, or clearing selected filters.</p>
              <button type="button" className="btn btn-primary mt-2" onClick={handleResetFilters}>
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="items-grid">
                {items.map((item) => (
                  <ItemCard key={item.id} item={item} />
                ))}
              </div>

              <Pagination meta={result.meta} onChange={handlePageChange} />
            </>
          )}
        </main>
      </div>
    </div>
  );
}

