import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Calendar, Tag, ArrowRight } from 'lucide-react';

export default function ItemCard({ item }) {
  if (!item) return null;

  const isLost = item.type === 'lost';

  return (
    <article className="item-card card">
      <div className="item-card-media">
        <img
          src={item.imageUrl || 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=600&q=80'}
          alt={`Photo of ${item.title}`}
          loading="lazy"
          className="item-card-img"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=600&q=80';
          }}
        />
        <div className="card-media-badges">
          <span className={`badge ${isLost ? 'badge-lost' : 'badge-found'}`}>
            {isLost ? 'Lost Item' : 'Found Item'}
          </span>
          <span className={`badge badge-${item.status}`}>
            {item.status}
          </span>
        </div>
      </div>

      <div className="item-card-body">
        <div className="item-card-meta">
          <span className="item-category">
            <Tag size={13} />
            {item.category}
          </span>
          <span className="item-date">
            <Calendar size={13} />
            {item.date}
          </span>
        </div>

        <h3 className="item-card-title">
          <Link to={`/items/${item.id}`}>{item.title}</Link>
        </h3>

        <div className="item-location">
          <MapPin size={14} className="location-icon" />
          <span>{item.location}</span>
        </div>

        <p className="item-desc-snippet">
          {item.description ? (
            item.description.length > 95
              ? `${item.description.substring(0, 95)}...`
              : item.description
          ) : 'No additional details provided.'}
        </p>

        <div className="item-card-footer">
          <Link to={`/items/${item.id}`} className="btn btn-sm btn-outline full-width">
            <span>View Details</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}

