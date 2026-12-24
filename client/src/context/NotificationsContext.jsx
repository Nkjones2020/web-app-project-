import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

const NotificationsContext = createContext(null);

export function NotificationsProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id;
  const currentUser = useRef(userId);
  currentUser.current = userId;
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    if (!userId) return;
    try {
      const { data, meta } = await api.getNotifications();
      if (currentUser.current !== userId) return; // logged out or switched meanwhile
      setNotifications(data);
      setUnreadCount(meta.unread);
    } catch (err) {
      console.warn('Failed to load notifications:', err.message);
    }
  }, [userId]);

  useEffect(() => {
    setNotifications([]);
    setUnreadCount(0);
    if (!userId) return undefined;
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [userId, fetchNotifications]);

  const update = async (action) => {
    try {
      await action();
    } catch (err) {
      console.warn('Failed to update notifications:', err.message);
    }
    await fetchNotifications();
  };

  const value = {
    notifications,
    unreadCount,
    fetchNotifications,
    markAsRead: (id) => update(() => api.markNotificationRead(id)),
    markAllAsRead: () => update(() => api.markAllNotificationsRead())
  };

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationsProvider');
  }
  return context;
}
