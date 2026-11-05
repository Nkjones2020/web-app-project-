import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';

export default function SearchBar({ value = '', onChange, placeholder = 'Search by keyword (e.g., Casio, ID card, backpack, iPhone)...' }) {
  const [query, setQuery] = useState(value);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  // 300ms debounce
  useEffect(() => {
    const handler = setTimeout(() => {
      if (query !== value) {
        onChange(query);
      }
    }, 300);

    return () => clearTimeout(handler);
  }, [query, value, onChange]);

  return (
    <div className="search-bar-wrapper">
      <div className="search-input-box">
        <Search size={18} className="search-icon" aria-hidden="true" />
        <label htmlFor="search-input" className="sr-only">Search items</label>
        <input
          id="search-input"
          type="search"
          className="search-input"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={() => {
              setQuery('');
              onChange('');
            }}
            aria-label="Clear search text"
          >
            <X size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

