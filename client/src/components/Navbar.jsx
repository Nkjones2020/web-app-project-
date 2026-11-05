import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationsContext';
import {
  Search,
  PlusCircle,
  Bell,
  User,
  Shield,
  LogOut,
  LogIn,
  Menu,
  X,
  Compass,
  CheckCircle2,
  Clock,
  ExternalLink
} from 'lucide-react';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout, switchUser } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountSwitcherOpen, setAccountSwitcherOpen] = useState(false);
  const navigate = useNavigate();

  // Preset demo accounts for quick role testing
  const demoAccounts = [
    {
      id: 'u-1',
      name: 'Kwame Mensah',
      role: 'student',
      label: 'Student (Engineering)',
      email: 'kwame.mensah@st.knust.edu.gh'
    },
    {
      id: 'u-2',
      name: 'Ama Owusu',
      role: 'student',
      label: 'Student (Business Admin)',
      email: 'ama.owusu@st.knust.edu.gh'
    },
    {
      id: 'u-admin-1',
      name: 'Security Admin',
      role: 'admin',
      label: 'Security Directorate (Admin)',
      email: 'admin.security@knust.edu.gh'
    },
    {
      id: 'u-admin-2',
      name: 'SRC Welfare',
      role: 'admin',
      label: 'SRC Welfare (Admin)',
      email: 'src.welfare@knust.edu.gh'
    }
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileMenuOpen(false);
  };

  const handleAccountSwitch = (acc) => {
    switchUser(acc);
    setAccountSwitcherOpen(false);
  };

  return (
    <header className="navbar-wrapper">
      <div className="container nav-container">
        {/* Brand Logo */}
        <Link to="/" className="brand-logo" onClick={() => setMobileMenuOpen(false)}>
          <div className="brand-crest">
            <span className="crest-knust">KNUST</span>
            <span className="crest-sub">FindIt</span>
          </div>
          <div className="brand-tagline">
            <span className="brand-title">FindIt</span>
            <span className="brand-sub">Campus Lost & Found</span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="nav-links desktop-only" aria-label="Main Navigation">
          <NavLink to="/" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
            Home
          </NavLink>
          <NavLink to="/browse" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
            <Search size={16} />
            Browse Items
          </NavLink>
          <NavLink to="/post" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
            <PlusCircle size={16} />
            Post Item
          </NavLink>

          {isAuthenticated && (
            <NavLink to="/activity" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              <Compass size={16} />
              My Activity
            </NavLink>
          )}

          {isAdmin && (
            <NavLink to="/admin" className={({ isActive }) => (isActive ? 'nav-link admin-pill active' : 'nav-link admin-pill')}>
              <Shield size={16} />
              Admin Portal
            </NavLink>
          )}
        </nav>

        {/* User / Action Right Side */}
        <div className="nav-actions">
          {/* Quick Demo Switcher */}
          <div className="demo-switcher-dropdown">
            <button
              type="button"
              className="btn btn-sm btn-secondary demo-switch-btn"
              onClick={() => setAccountSwitcherOpen(!accountSwitcherOpen)}
              title="Quickly switch demo personas"
            >
              <User size={14} />
              <span className="desktop-only">Demo: {user ? user.name.split(' ')[0] : 'Guest'}</span>
            </button>

            {accountSwitcherOpen && (
              <div className="dropdown-panel switcher-panel">
                <div className="dropdown-header">Switch Demo Persona</div>
                <div className="switcher-list">
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      className={`switcher-item ${user?.id === acc.id ? 'active' : ''}`}
                      onClick={() => handleAccountSwitch(acc)}
                    >
                      <div className="switcher-info">
                        <strong>{acc.name}</strong>
                        <span>{acc.label}</span>
                      </div>
                      {acc.role === 'admin' ? (
                        <span className="badge badge-claimed">Admin</span>
                      ) : (
                        <span className="badge badge-open">Student</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Notifications Bell */}
          {isAuthenticated && (
            <div className="notifications-dropdown-wrapper">
              <button
                type="button"
                className="btn-icon bell-btn"
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                aria-label={`Notifications, ${unreadCount} unread`}
              >
                <Bell size={20} />
                {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
              </button>

              {notificationsOpen && (
                <div className="dropdown-panel notif-panel">
                  <div className="dropdown-header">
                    <span>Notifications ({unreadCount} unread)</span>
                    {unreadCount > 0 && (
                      <button type="button" className="text-btn" onClick={markAllAsRead}>
                        Mark all as read
                      </button>
                    )}
                  </div>
                  <div className="notif-list">
                    {notifications.length === 0 ? (
                      <div className="empty-notifs">No notifications yet</div>
                    ) : (
                      notifications.slice(0, 6).map((notif) => (
                        <div
                          key={notif.id}
                          className={`notif-item ${notif.read ? 'read' : 'unread'}`}
                          onClick={() => {
                            markAsRead(notif.id);
                            if (notif.itemId) {
                              navigate(`/items/${notif.itemId}`);
                              setNotificationsOpen(false);
                            }
                          }}
                        >
                          <div className="notif-title">
                            <strong>{notif.title || 'Notification'}</strong>
                            {!notif.read && <span className="unread-dot" />}
                          </div>
                          <p className="notif-msg">{notif.message}</p>
                          <span className="notif-time">
                            {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Auth Actions */}
          {isAuthenticated ? (
            <div className="user-profile-menu desktop-only">
              <button type="button" className="btn btn-sm btn-secondary" onClick={handleLogout} title="Sign out">
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="auth-buttons desktop-only">
              <Link to="/login" className="btn btn-sm btn-primary">
                <LogIn size={16} />
                <span>Log In</span>
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            className="mobile-toggle mobile-only"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle mobile menu"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="mobile-nav-drawer mobile-only">
          <NavLink to="/" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
            Home
          </NavLink>
          <NavLink to="/browse" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
            Browse Items
          </NavLink>
          <NavLink to="/post" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
            Post Item (Lost / Found)
          </NavLink>

          {isAuthenticated && (
            <NavLink to="/activity" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
              My Activity & Matches
            </NavLink>
          )}

          {isAdmin && (
            <NavLink to="/admin" className="mobile-nav-link admin-highlight" onClick={() => setMobileMenuOpen(false)}>
              Admin Portal
            </NavLink>
          )}

          <div className="mobile-drawer-auth">
            {isAuthenticated ? (
              <button type="button" className="btn btn-outline full-width" onClick={handleLogout}>
                <LogOut size={16} /> Logout ({user.name})
              </button>
            ) : (
              <Link to="/login" className="btn btn-primary full-width" onClick={() => setMobileMenuOpen(false)}>
                <LogIn size={16} /> Log In / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

