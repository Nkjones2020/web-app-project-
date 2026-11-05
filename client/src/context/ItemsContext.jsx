import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { findMatchesForItem } from '../services/matching';

const ItemsContext = createContext(null);

export function ItemsProvider({ children }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchItems = useCallback(async (filters = {}) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getItems(filters);
      setItems(data || []);
      return data;
    } catch (err) {
      setError(err.message || 'Failed to load items.');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const addItem = async (itemData) => {
    try {
      const created = await api.createItem(itemData);
      setItems((prev) => [created, ...prev]);

      // Run Smart Matching check against existing open items of opposite type
      const oppositeType = created.type === 'lost' ? 'found' : 'lost';
      const oppositeItems = items.filter((i) => i.type === oppositeType && i.status === 'open');
      const matches = findMatchesForItem(created, oppositeItems, 60);

      // If high-confidence match found, create a notification for the posting user
      if (matches.length > 0) {
        const topMatch = matches[0];
        try {
          await api.createNotification({
            userId: created.userId,
            type: 'match',
            title: 'Potential Smart Match Found!',
            message: `A ${oppositeType} item "${topMatch.item.title}" closely matches your report (Match Score: ${topMatch.score}%).`,
            itemId: topMatch.item.id
          });
        } catch (notifErr) {
          console.warn('Could not dispatch match notification:', notifErr);
        }
      }

      return { item: created, matches };
    } catch (err) {
      setError(err.message || 'Failed to post item.');
      throw err;
    }
  };

  const updateItemStatus = async (id, status) => {
    try {
      const updated = await api.updateItem(id, { status });
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
      return updated;
    } catch (err) {
      setError(err.message || 'Failed to update item status.');
      throw err;
    }
  };

  const removeItem = async (id) => {
    try {
      await api.deleteItem(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message || 'Failed to delete item.');
      throw err;
    }
  };

  const getItem = (id) => {
    return items.find((i) => String(i.id) === String(id));
  };

  const value = {
    items,
    loading,
    error,
    fetchItems,
    addItem,
    updateItemStatus,
    removeItem,
    getItem,
    refreshItems: () => fetchItems()
  };

  return <ItemsContext.Provider value={value}>{children}</ItemsContext.Provider>;
}

export function useItems() {
  const context = useContext(ItemsContext);
  if (!context) {
    throw new Error('useItems must be used within an ItemsProvider');
  }
  return context;
}

