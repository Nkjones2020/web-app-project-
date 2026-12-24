import React from 'react';

export default function Pagination({ meta, onChange }) {
  const totalPages = Math.ceil((meta?.total || 0) / (meta?.limit || 1));
  if (totalPages <= 1) return null;
  return (
    <div className="pagination-bar">
      <button
        type="button"
        className="btn btn-sm btn-secondary"
        disabled={meta.page <= 1}
        onClick={() => onChange(meta.page - 1)}
      >
        Previous
      </button>
      <span className="pagination-info">
        Page <strong>{meta.page}</strong> of <strong>{totalPages}</strong>
      </span>
      <button
        type="button"
        className="btn btn-sm btn-secondary"
        disabled={meta.page >= totalPages}
        onClick={() => onChange(meta.page + 1)}
      >
        Next
      </button>
    </div>
  );
}
