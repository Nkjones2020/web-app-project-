/**
 * KNUST FindIt - Pure Vanilla HTML, CSS & JavaScript Client
 * Campus Lost & Found Platform for Kwame Nkrumah University of Science and Technology
 * 
 * Features:
 * - Liquid Glassmorphism UI & KNUST Brand Identity
 * - Zero-build architecture (works directly via file:/// or any web server)
 * - Full offline persistence via localStorage + seed data
 * - Hash-based client-side router (#home, #browse, #item/:id, #post, #activity, #admin, #login)
 * - Anti-Fraud Claim Verification with 20-character secret proof validation
 * - AI Smart Match Simulator & real-time matching scoring engine
 * - Client-side Canvas photo compression (<150KB)
 * - Multi-persona demo switcher (Kwame Mensah, Ama Owusu, Security Admin, SRC Welfare)
 */

(function () {
  'use strict';

  // -------------------------------------------------------------
  // 1. STORAGE & STATE MANAGEMENT
  // -------------------------------------------------------------
  const DB_KEY = 'knust_findit_db';
  const USER_KEY = 'knust_findit_user';

  function getStore() {
    try {
      const saved = localStorage.getItem(DB_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to read from localStorage:', e);
    }
    const seed = window.FINDIT_SEED_DATA || { users: [], items: [], claims: [], notifications: [] };
    saveStore(seed);
    return seed;
  }

  function saveStore(data) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  }

  function getCurrentUser() {
    try {
      const saved = localStorage.getItem(USER_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    const store = getStore();
    const defaultUser = store.users.find(u => u.id === 'u-1') || store.users[0] || {
      id: 'u-1',
      name: 'Kwame Mensah',
      email: 'kwame.mensah@st.knust.edu.gh',
      role: 'student',
      hall: 'Unity Hall',
      department: 'Computer Engineering',
      phone: '+233 24 123 4567',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
    };
    setCurrentUser(defaultUser);
    return defaultUser;
  }

  function setCurrentUser(user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  // -------------------------------------------------------------
  // 2. SVG ICON DICTIONARY
  // -------------------------------------------------------------
  const ICONS = {
    search: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>',
    plus: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>',
    bell: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>',
    shield: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>',
    check: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>',
    x: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>',
    filter: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>',
    mapPin: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>',
    calendar: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>',
    user: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>',
    logOut: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>',
    sparkles: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"></path></svg>',
    arrowLeft: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>',
    upload: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>',
    phone: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>',
    mail: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>',
    info: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>',
    lock: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>',
    refresh: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>',
    chevronRight: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>',
    tag: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>',
    clock: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>'
  };

  function getIcon(name) {
    return ICONS[name] || '';
  }

  // -------------------------------------------------------------
  // 3. TOAST NOTIFICATION SYSTEM
  // -------------------------------------------------------------
  function showToast(message, type = 'info', duration = 3500) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type} animate-slide-up`;
    
    let iconSvg = getIcon('info');
    if (type === 'success') iconSvg = getIcon('check');
    if (type === 'error') iconSvg = getIcon('x');

    toast.innerHTML = `
      <div class="toast-icon">${iconSvg}</div>
      <div class="toast-message">${escapeHtml(message)}</div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  // -------------------------------------------------------------
  // 4. SMART MATCHING ENGINE (Category 40, Location 25, Date 15, Keywords 20)
  // -------------------------------------------------------------
  function calculateMatchScore(itemA, itemB) {
    if (!itemA || !itemB) return 0;
    if (itemA.type === itemB.type) return 0; // Only match lost with found

    let score = 0;

    // 1. Category Match (40 pts)
    if (itemA.category && itemB.category && itemA.category.toLowerCase() === itemB.category.toLowerCase()) {
      score += 40;
    }

    // 2. Location Proximity (25 pts)
    if (itemA.location && itemB.location) {
      const locA = itemA.location.toLowerCase();
      const locB = itemB.location.toLowerCase();
      if (locA === locB) {
        score += 25;
      } else if (
        (locA.includes('engineering') && locB.includes('engineering')) ||
        (locA.includes('hall') && locB.includes('hall')) ||
        (locA.includes('library') && locB.includes('library')) ||
        (locA.includes('business') && locB.includes('business'))
      ) {
        score += 15;
      }
    }

    // 3. Date Window Proximity (15 pts)
    if (itemA.date && itemB.date) {
      const diffMs = Math.abs(new Date(itemA.date).getTime() - new Date(itemB.date).getTime());
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      if (diffDays <= 2) score += 15;
      else if (diffDays <= 5) score += 10;
      else if (diffDays <= 10) score += 5;
    }

    // 4. Text & Physical Keywords Overlap (20 pts)
    const textA = (itemA.title + ' ' + (itemA.description || '')).toLowerCase();
    const textB = (itemB.title + ' ' + (itemB.description || '')).toLowerCase();
    
    const stopWords = new Set(['the', 'and', 'for', 'with', 'this', 'that', 'from', 'have', 'lost', 'found', 'room', 'block', 'near']);
    const wordsA = textA.match(/\b[a-z0-9]{3,}\b/g) || [];
    const significantA = wordsA.filter(w => !stopWords.has(w));
    
    let matchedKeywords = 0;
    for (const word of significantA) {
      if (textB.includes(word)) {
        matchedKeywords++;
      }
    }

    if (matchedKeywords >= 3) score += 20;
    else if (matchedKeywords >= 2) score += 14;
    else if (matchedKeywords >= 1) score += 8;

    return Math.min(100, Math.max(0, score));
  }

  function findSmartMatches(targetItem, allItems) {
    if (!targetItem) return [];
    return allItems
      .filter(item => item.id !== targetItem.id && item.type !== targetItem.type)
      .map(item => ({
        item,
        score: calculateMatchScore(targetItem, item)
      }))
      .filter(m => m.score >= 35)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }

  // -------------------------------------------------------------
  // 5. CLIENT-SIDE CANVAS IMAGE COMPRESSION (<150KB)
  // -------------------------------------------------------------
  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        reject(new Error('Selected file is not an image'));
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 800;
          let width = img.width;
          let height = img.height;

          if (width > height && width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          // Compress to JPEG with 0.75 quality (typically 40KB - 90KB)
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.75);
          resolve(compressedDataUrl);
        };
        img.onerror = () => reject(new Error('Failed to load image file'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  // -------------------------------------------------------------
  // 6. UTILITY HELPERS
  // -------------------------------------------------------------
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(dateStr) {
    if (!dateStr) return 'Recent';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  }

  // -------------------------------------------------------------
  // 7. NAVBAR COMPONENT
  // -------------------------------------------------------------
  function renderNavbar() {
    const user = getCurrentUser();
    const store = getStore();
    const currentHash = window.location.hash.split('?')[0] || '#home';
    const container = document.getElementById('navbar-container');
    if (!container) return;

    const unreadCount = (store.notifications || []).filter(n => !n.read && n.userId === user.id).length;

    container.innerHTML = `
      <nav class="navbar glass-card">
        <div class="nav-container">
          <a href="#home" class="nav-brand">
            <div class="brand-crest">
              ${getIcon('shield')}
            </div>
            <div class="brand-text">
              <span class="brand-name">KNUST <span class="brand-accent">FindIt</span></span>
              <span class="brand-tagline">Campus Lost & Found</span>
            </div>
          </a>

          <div class="nav-links">
            <a href="#home" class="nav-link ${currentHash === '#home' || currentHash === '' ? 'active' : ''}">Home</a>
            <a href="#browse" class="nav-link ${currentHash === '#browse' ? 'active' : ''}">Browse Items</a>
            <a href="#post" class="nav-link ${currentHash === '#post' ? 'active' : ''}">+ Report Item</a>
            <a href="#activity" class="nav-link ${currentHash === '#activity' ? 'active' : ''}">My Activity</a>
            <a href="#admin" class="nav-link nav-link-admin ${currentHash === '#admin' ? 'active' : ''}">
              ${getIcon('shield')} Admin Panel
            </a>
          </div>

          <div class="nav-actions">
            <!-- Persona Switcher Dropdown -->
            <div class="persona-dropdown">
              <button class="persona-btn btn-glass" id="persona-toggle-btn" title="Switch Demo Persona">
                <img src="${user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}" class="user-avatar-sm" alt="${user.name}" />
                <span class="persona-name">${user.name.split(' ')[0]}</span>
                <span class="badge ${user.role === 'admin' ? 'badge-gold' : 'badge-green'}">${user.role === 'admin' ? 'Admin' : 'Student'}</span>
              </button>
              <div class="persona-menu glass-card" id="persona-menu">
                <div class="persona-menu-header">Quick Demo Personas:</div>
                ${store.users.map(u => `
                  <button class="persona-item ${u.id === user.id ? 'active' : ''}" data-user-id="${u.id}">
                    <img src="${u.avatar}" class="user-avatar-xs" alt="${u.name}" />
                    <div class="persona-item-info">
                      <div class="persona-item-name">${escapeHtml(u.name)}</div>
                      <div class="persona-item-sub">${escapeHtml(u.department || u.role)} • <span class="text-gold">${u.role}</span></div>
                    </div>
                  </button>
                `).join('')}
              </div>
            </div>

            <!-- Notifications Bell -->
            <button class="btn-icon btn-glass notif-btn" id="notif-toggle-btn" title="Notifications">
              ${getIcon('bell')}
              ${unreadCount > 0 ? `<span class="notif-badge">${unreadCount}</span>` : ''}
            </button>
          </div>
        </div>
      </nav>
    `;

    // Dropdown toggles
    const personaBtn = document.getElementById('persona-toggle-btn');
    const personaMenu = document.getElementById('persona-menu');
    if (personaBtn && personaMenu) {
      personaBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        personaMenu.classList.toggle('show');
      });
    }

    document.querySelectorAll('.persona-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const uid = btn.getAttribute('data-user-id');
        const targetUser = store.users.find(u => u.id === uid);
        if (targetUser) {
          setCurrentUser(targetUser);
          showToast(`Switched persona to ${targetUser.name} (${targetUser.role})`, 'success');
          renderNavbar();
          router();
        }
      });
    });

    const notifBtn = document.getElementById('notif-toggle-btn');
    if (notifBtn) {
      notifBtn.addEventListener('click', () => {
        const notifs = (store.notifications || []).filter(n => n.userId === user.id);
        if (notifs.length === 0) {
          showToast('No new notifications for your account', 'info');
        } else {
          showToast(`You have ${notifs.length} active updates in My Activity`, 'info');
          window.location.hash = '#activity';
        }
      });
    }

    document.addEventListener('click', () => {
      if (personaMenu) personaMenu.classList.remove('show');
    });
  }

  // -------------------------------------------------------------
  // 8. FOOTER COMPONENT
  // -------------------------------------------------------------
  function renderFooter() {
    const container = document.getElementById('footer-container');
    if (!container) return;
    container.innerHTML = `
      <footer class="footer glass-card">
        <div class="footer-container">
          <div class="footer-col">
            <div class="footer-brand">
              <span class="brand-crest-sm">${getIcon('shield')}</span>
              <strong>KNUST FindIt</strong>
            </div>
            <p class="footer-desc">
              The official centralized lost-and-found platform designed specifically for students, staff, and faculty of Kwame Nkrumah University of Science & Technology, Kumasi.
            </p>
            <div class="footer-badge">Course Project: CSM 399 • 2026/2027</div>
          </div>
          <div class="footer-col">
            <h4>Quick Navigation</h4>
            <ul class="footer-links">
              <li><a href="#home">Home</a></li>
              <li><a href="#browse">Browse Found & Lost Directory</a></li>
              <li><a href="#post">Submit New Item</a></li>
              <li><a href="#activity">My Verification History</a></li>
              <li><a href="#admin">Admin Claims Desk</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>KNUST Safety Contacts</h4>
            <p class="footer-contact"><strong>Security Directorate:</strong> +233 32 206 0000</p>
            <p class="footer-contact"><strong>Main Post:</strong> Administration Block Ground Floor</p>
            <p class="footer-contact"><strong>Library Desk:</strong> Prempeh II Library Circulation</p>
            <p class="footer-contact"><strong>SRC Welfare:</strong> SRC Union Building</p>
          </div>
        </div>
        <div class="footer-bottom">
          <div>© 2026 KNUST FindIt Platform. Built with Liquid Glass UI for KNUST Students.</div>
          <div>All rights reserved. Secure student-verified property handover.</div>
        </div>
      </footer>
    `;
  }

  // -------------------------------------------------------------
  // 9. VIEW: HOME (#home)
  // -------------------------------------------------------------
  function renderHome() {
    const main = document.getElementById('main-content');
    const store = getStore();
    const items = store.items || [];
    const openCount = items.filter(i => i.status === 'open').length;
    const claimedCount = items.filter(i => i.status === 'claimed' || i.status === 'returned').length;
    const claimsCount = (store.claims || []).length;
    const recentItems = [...items].reverse().slice(0, 6);

    main.innerHTML = `
      <div class="page-container animate-fade-in">
        <!-- Hero Section -->
        <section class="hero-section glass-card-elevated">
          <div class="hero-badge">
            ${getIcon('sparkles')}
            <span>Official KNUST Campus Lost & Found System</span>
          </div>
          <h1 class="hero-title">
            Never Lose What Matters on <span class="gradient-text">KNUST Campus</span>
          </h1>
          <p class="hero-subtitle">
            A fast, student-first platform connecting lost property with their rightful owners across all colleges, halls of residence, and lecture theatres.
          </p>

          <!-- Quick Search Bar -->
          <div class="hero-search-box glass-card">
            <span class="search-icon">${getIcon('search')}</span>
            <input type="text" id="hero-search-input" placeholder="Search by item name (e.g. Casio calculator, Ghana Card, Unity Hall keys...)" />
            <button class="btn btn-primary" id="hero-search-btn">Find Item</button>
          </div>

          <div class="hero-cta-buttons">
            <a href="#post" class="btn btn-primary btn-lg">
              ${getIcon('plus')} Report Lost or Found Item
            </a>
            <a href="#browse" class="btn btn-secondary btn-lg">
              ${getIcon('search')} Browse Campus Directory
            </a>
          </div>
        </section>

        <!-- Stats Bar -->
        <div class="stats-grid">
          <div class="stat-card glass-card">
            <div class="stat-num text-primary">${items.length}</div>
            <div class="stat-label">Total Items Cataloged</div>
          </div>
          <div class="stat-card glass-card">
            <div class="stat-num text-gold">${claimedCount}</div>
            <div class="stat-label">Belongings Reunited</div>
          </div>
          <div class="stat-card glass-card">
            <div class="stat-num text-emerald">${claimsCount}</div>
            <div class="stat-label">Verified Claims Handled</div>
          </div>
          <div class="stat-card glass-card">
            <div class="stat-num text-cyan">100%</div>
            <div class="stat-label">KNUST Campus Coverage</div>
          </div>
        </div>

        <!-- Interactive Smart Match Simulator -->
        <section class="smart-simulator-section glass-card">
          <div class="section-header">
            <div>
              <div class="badge badge-gold">${getIcon('sparkles')} AI Match Simulator</div>
              <h2 class="section-title">Interactive Smart Match Scoring Engine</h2>
              <p class="section-subtitle">Experience how our multi-factor algorithm predicts whether a found item matches a student's lost report.</p>
            </div>
          </div>

          <div class="simulator-box">
            <div class="simulator-controls">
              <div class="form-group">
                <label>1. Category Match (Weight: 40 pts)</label>
                <select id="sim-cat" class="form-control">
                  <option value="40" selected>Exact Match (Both 'Calculator' or 'ID Card') [+40 pts]</option>
                  <option value="0">Different Category [+0 pts]</option>
                </select>
              </div>

              <div class="form-group">
                <label>2. KNUST Location Proximity (Weight: 25 pts)</label>
                <select id="sim-loc" class="form-control">
                  <option value="25" selected>Exact Location (e.g. Both Engineering Block B) [+25 pts]</option>
                  <option value="15">Same Campus Zone (e.g. Both in College of Science) [+15 pts]</option>
                  <option value="0">Opposite End of Campus [+0 pts]</option>
                </select>
              </div>

              <div class="form-group">
                <label>3. Date Window Proximity (Weight: 15 pts)</label>
                <select id="sim-date" class="form-control">
                  <option value="15" selected>Within 48 Hours [+15 pts]</option>
                  <option value="10">Within 5 Days [+10 pts]</option>
                  <option value="0">More than 2 Weeks Apart [+0 pts]</option>
                </select>
              </div>

              <div class="form-group">
                <label>4. Identifying Keyword & Secret Marks (Weight: 20 pts)</label>
                <select id="sim-key" class="form-control">
                  <option value="20" selected>Multiple Distinct Matching Tokens (e.g. 'Red Tape', 'Carved Initials') [+20 pts]</option>
                  <option value="10">Single Matching Token [+10 pts]</option>
                  <option value="0">No Matching Tokens [+0 pts]</option>
                </select>
              </div>
            </div>

            <div class="simulator-output glass-card-elevated">
              <div class="sim-score-circle" id="sim-score-display">100%</div>
              <div class="sim-verdict" id="sim-verdict-display">High Confidence Match!</div>
              <p class="sim-explanation" id="sim-expl-display">
                Strong biological match across category, location, and physical identifiers. High likelihood of genuine owner.
              </p>
              <div class="sim-badge" id="sim-badge-display">Auto-Alert Triggered to Student</div>
            </div>
          </div>
        </section>

        <!-- Recent Items Section -->
        <section class="recent-section">
          <div class="section-header-split">
            <div>
              <h2 class="section-title">Recently Reported Items</h2>
              <p class="section-subtitle">Real-time reports across Kwame Nkrumah University campus</p>
            </div>
            <a href="#browse" class="btn btn-glass">View All Items ${getIcon('chevronRight')}</a>
          </div>

          <div class="items-grid">
            ${recentItems.map(item => renderItemCard(item)).join('')}
          </div>
        </section>

        <!-- How It Works Section -->
        <section class="workflow-section glass-card">
          <h2 class="section-title text-center">How KNUST FindIt Protects Your Belongings</h2>
          <p class="section-subtitle text-center">Engineered with anti-fraud verification and official campus security coordination</p>
          
          <div class="workflow-grid">
            <div class="workflow-card">
              <div class="step-num">01</div>
              <h3>Report with Canvas Compression</h3>
              <p>Snap a photo right from your phone. Our client-side canvas compressor securely stores crystal-clear images under 150KB.</p>
            </div>
            <div class="workflow-card">
              <div class="step-num">02</div>
              <h3>Smart Matching</h3>
              <p>Our algorithm compares location, category, date windows, and keywords to proactively alert owners when an item is turned in.</p>
            </div>
            <div class="workflow-card">
              <div class="step-num">03</div>
              <h3>Anti-Fraud Verification</h3>
              <p>Claimants must supply undisclosed secret proof (scratch marks, wallpaper, serial numbers). Admin verifies before handover.</p>
            </div>
          </div>
        </section>
      </div>
    `;

    // Search input handler
    const searchInput = document.getElementById('hero-search-input');
    const searchBtn = document.getElementById('hero-search-btn');
    const doSearch = () => {
      const q = encodeURIComponent((searchInput.value || '').trim());
      window.location.hash = `#browse?q=${q}`;
    };
    if (searchBtn) searchBtn.addEventListener('click', doSearch);
    if (searchInput) {
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') doSearch();
      });
    }

    // Simulator interactive calculation
    const updateSim = () => {
      const c = parseInt(document.getElementById('sim-cat').value, 10);
      const l = parseInt(document.getElementById('sim-loc').value, 10);
      const d = parseInt(document.getElementById('sim-date').value, 10);
      const k = parseInt(document.getElementById('sim-key').value, 10);
      const total = c + l + d + k;

      const scoreEl = document.getElementById('sim-score-display');
      const verdEl = document.getElementById('sim-verdict-display');
      const explEl = document.getElementById('sim-expl-display');
      const badgeEl = document.getElementById('sim-badge-display');

      if (!scoreEl) return;
      scoreEl.textContent = `${total}%`;

      if (total >= 80) {
        scoreEl.style.borderColor = 'var(--primary)';
        scoreEl.style.color = 'var(--primary)';
        verdEl.textContent = 'High Confidence Match!';
        explEl.textContent = 'Strong correlation across category, location proximity, and physical marks. Automatic high-priority claim recommendation.';
        badgeEl.textContent = 'Auto-Alert Triggered to Student';
        badgeEl.className = 'sim-badge badge-green';
      } else if (total >= 50) {
        scoreEl.style.borderColor = 'var(--gold)';
        scoreEl.style.color = 'var(--gold)';
        verdEl.textContent = 'Moderate Match (Needs Review)';
        explEl.textContent = 'Shared attributes detected. Student notified to inspect photos and verify distinct characteristics.';
        badgeEl.textContent = 'Possible Match Notification';
        badgeEl.className = 'sim-badge badge-gold';
      } else {
        scoreEl.style.borderColor = 'var(--text-muted)';
        scoreEl.style.color = 'var(--text-muted)';
        verdEl.textContent = 'Low Similarity';
        explEl.textContent = 'Minimal shared attributes between these two items. Unlikely to be the same physical object.';
        badgeEl.textContent = 'No Action Recommended';
        badgeEl.className = 'sim-badge';
      }
    };

    ['sim-cat', 'sim-loc', 'sim-date', 'sim-key'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', updateSim);
    });
    updateSim();
  }

  // -------------------------------------------------------------
  // 10. REUSABLE ITEM CARD RENDERER
  // -------------------------------------------------------------
  function renderItemCard(item) {
    const isLost = item.type === 'lost';
    return `
      <div class="item-card glass-card" onclick="window.location.hash='#item/${item.id}'">
        <div class="item-card-image-wrap">
          <img src="${item.imageUrl || 'https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?auto=format&fit=crop&w=600&q=80'}" alt="${escapeHtml(item.title)}" class="item-card-image" loading="lazy" />
          <div class="item-type-badge ${isLost ? 'badge-lost' : 'badge-found'}">
            ${isLost ? 'LOST' : 'FOUND'}
          </div>
          <div class="item-status-badge status-${item.status}">
            ${item.status.toUpperCase()}
          </div>
        </div>
        <div class="item-card-body">
          <div class="item-card-category">${escapeHtml(item.category || 'General')}</div>
          <h3 class="item-card-title">${escapeHtml(item.title)}</h3>
          <p class="item-card-desc">${escapeHtml(item.description ? item.description.slice(0, 85) + '...' : '')}</p>
          <div class="item-card-meta">
            <span class="meta-item">${getIcon('mapPin')} ${escapeHtml(item.location || 'KNUST Campus')}</span>
            <span class="meta-item">${getIcon('calendar')} ${formatDate(item.date)}</span>
          </div>
        </div>
        <div class="item-card-footer">
          <span class="reporter-chip">By ${escapeHtml((item.contactName || 'Student').split(' ')[0])}</span>
          <span class="view-details-link">Details ${getIcon('chevronRight')}</span>
        </div>
      </div>
    `;
  }

  // -------------------------------------------------------------
  // 11. VIEW: BROWSE (#browse)
  // -------------------------------------------------------------
  function renderBrowse() {
    const main = document.getElementById('main-content');
    const store = getStore();
    const items = store.items || [];

    // Parse URL query params
    const hash = window.location.hash;
    const queryString = hash.includes('?') ? hash.split('?')[1] : '';
    const params = new URLSearchParams(queryString);
    const initialQuery = params.get('q') || '';
    const initialType = params.get('type') || 'all';
    const initialCategory = params.get('category') || 'all';

    const categories = ['all', 'Calculator', 'ID & Cards', 'Electronics', 'Books & Academic', 'Bags', 'Keys', 'Accessories', 'Others'];
    const locations = [
      'all',
      'Engineering Block B',
      'Prempeh II Library',
      'KNUST Commercial Area',
      'Unity Hall (Conti)',
      'Africa Hall',
      'Independence Hall',
      'Queens Hall',
      'Great Hall Complex',
      'College of Science',
      'KNUST Business School (KSB)',
      'Casely Hayford Building',
      'Brunei Complex',
      'Sports Stadium'
    ];

    main.innerHTML = `
      <div class="page-container animate-fade-in">
        <div class="page-header">
          <h1 class="page-title">Campus Lost & Found Directory</h1>
          <p class="page-subtitle">Search, filter, and discover reported lost and found valuables across KNUST.</p>
        </div>

        <!-- Filter Controls -->
        <div class="browse-controls glass-card">
          <div class="search-input-wrap">
            <span class="search-icon">${getIcon('search')}</span>
            <input type="text" id="browse-search-input" class="form-control" placeholder="Search keywords, items, or distinct marks..." value="${escapeHtml(initialQuery)}" />
            ${initialQuery ? `<button class="clear-search-btn" id="browse-clear-search">${getIcon('x')}</button>` : ''}
          </div>

          <div class="filter-row">
            <!-- Type Selector -->
            <div class="type-filter-group">
              <button class="type-btn ${initialType === 'all' ? 'active' : ''}" data-type="all">All</button>
              <button class="type-btn ${initialType === 'lost' ? 'active' : ''}" data-type="lost">Lost Only</button>
              <button class="type-btn ${initialType === 'found' ? 'active' : ''}" data-type="found">Found Only</button>
            </div>

            <!-- Location Dropdown -->
            <div class="dropdown-filter">
              <select id="browse-location-select" class="form-control select-control">
                <option value="all">All KNUST Locations</option>
                ${locations.filter(l => l !== 'all').map(loc => `<option value="${escapeHtml(loc)}">${escapeHtml(loc)}</option>`).join('')}
              </select>
            </div>

            <!-- Status Dropdown -->
            <div class="dropdown-filter">
              <select id="browse-status-select" class="form-control select-control">
                <option value="all">All Statuses</option>
                <option value="open">Open (Unclaimed)</option>
                <option value="claimed">Claimed</option>
                <option value="returned">Returned to Owner</option>
              </select>
            </div>
          </div>

          <!-- Category Chips -->
          <div class="category-chips-row">
            ${categories.map(cat => `
              <button class="cat-chip ${initialCategory.toLowerCase() === cat.toLowerCase() ? 'active' : ''}" data-category="${cat}">
                ${cat === 'all' ? 'All Categories' : cat}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Results Counter & Grid -->
        <div class="results-header">
          <div id="results-count-text" class="results-count">Showing items...</div>
          <a href="#post" class="btn btn-primary btn-sm">${getIcon('plus')} Post New Item</a>
        </div>

        <div id="browse-items-grid" class="items-grid"></div>
      </div>
    `;

    // Filter Logic
    let currentFilters = {
      query: initialQuery.toLowerCase(),
      type: initialType,
      category: initialCategory.toLowerCase(),
      location: 'all',
      status: 'all'
    };

    function applyFilters() {
      let filtered = items.filter(item => {
        // Query match
        if (currentFilters.query) {
          const haystack = (item.title + ' ' + (item.description || '') + ' ' + (item.category || '') + ' ' + (item.location || '')).toLowerCase();
          if (!haystack.includes(currentFilters.query)) return false;
        }
        // Type match
        if (currentFilters.type !== 'all' && item.type !== currentFilters.type) return false;
        // Category match
        if (currentFilters.category !== 'all' && (item.category || '').toLowerCase() !== currentFilters.category) return false;
        // Location match
        if (currentFilters.location !== 'all' && (item.location || '').toLowerCase() !== currentFilters.location.toLowerCase()) return false;
        // Status match
        if (currentFilters.status !== 'all' && item.status !== currentFilters.status) return false;

        return true;
      });

      // Update grid
      const grid = document.getElementById('browse-items-grid');
      const countText = document.getElementById('results-count-text');

      if (countText) {
        countText.innerHTML = `Showing <strong>${filtered.length}</strong> ${filtered.length === 1 ? 'item' : 'items'}`;
      }

      if (!grid) return;
      if (filtered.length === 0) {
        grid.innerHTML = `
          <div class="empty-state glass-card col-span-full">
            <div class="empty-icon">${getIcon('search')}</div>
            <h3>No matching items found</h3>
            <p>Try adjusting your search terms or relaxing category and location filters.</p>
            <button class="btn btn-secondary mt-3" id="reset-filters-btn">Reset All Filters</button>
          </div>
        `;
        const resetBtn = document.getElementById('reset-filters-btn');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            currentFilters = { query: '', type: 'all', category: 'all', location: 'all', status: 'all' };
            document.getElementById('browse-search-input').value = '';
            document.querySelectorAll('.type-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-type') === 'all'));
            document.querySelectorAll('.cat-chip').forEach(b => b.classList.toggle('active', b.getAttribute('data-category') === 'all'));
            document.getElementById('browse-location-select').value = 'all';
            document.getElementById('browse-status-select').value = 'all';
            applyFilters();
          });
        }
      } else {
        grid.innerHTML = filtered.map(item => renderItemCard(item)).join('');
      }
    }

    // Bind event listeners
    const searchInput = document.getElementById('browse-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        currentFilters.query = e.target.value.trim().toLowerCase();
        applyFilters();
      });
    }

    const clearBtn = document.getElementById('browse-clear-search');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        currentFilters.query = '';
        clearBtn.remove();
        applyFilters();
      });
    }

    document.querySelectorAll('.type-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilters.type = btn.getAttribute('data-type');
        applyFilters();
      });
    });

    document.querySelectorAll('.cat-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.cat-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        currentFilters.category = chip.getAttribute('data-category').toLowerCase();
        applyFilters();
      });
    });

    const locSelect = document.getElementById('browse-location-select');
    if (locSelect) {
      locSelect.addEventListener('change', (e) => {
        currentFilters.location = e.target.value;
        applyFilters();
      });
    }

    const statusSelect = document.getElementById('browse-status-select');
    if (statusSelect) {
      statusSelect.addEventListener('change', (e) => {
        currentFilters.status = e.target.value;
        applyFilters();
      });
    }

    applyFilters();
  }

  // -------------------------------------------------------------
  // 12. VIEW: ITEM DETAIL (#item/:id)
  // -------------------------------------------------------------
  function renderItemDetail(id) {
    const main = document.getElementById('main-content');
    const store = getStore();
    const user = getCurrentUser();
    const item = (store.items || []).find(i => i.id === id);

    if (!item) {
      main.innerHTML = `
        <div class="page-container">
          <div class="empty-state glass-card">
            <h3>Item Not Found</h3>
            <p>The requested campus item does not exist or may have been removed.</p>
            <a href="#browse" class="btn btn-primary mt-3">${getIcon('arrowLeft')} Back to Directory</a>
          </div>
        </div>
      `;
      return;
    }

    const isLost = item.type === 'lost';
    const isOwner = item.userId === user.id;
    const smartMatches = findSmartMatches(item, store.items || []);

    main.innerHTML = `
      <div class="page-container animate-fade-in">
        <!-- Breadcrumb -->
        <div class="breadcrumb-bar">
          <a href="#browse" class="breadcrumb-link">${getIcon('arrowLeft')} Back to Directory</a>
          <span class="breadcrumb-sep">/</span>
          <span class="breadcrumb-current">${escapeHtml(item.title)}</span>
        </div>

        <div class="item-detail-layout">
          <!-- Left Column: Media & Primary Actions -->
          <div class="item-detail-left">
            <div class="detail-image-box glass-card">
              <img src="${item.imageUrl || 'https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?auto=format&fit=crop&w=800&q=80'}" alt="${escapeHtml(item.title)}" class="detail-main-image" />
              <div class="detail-badge-overlay">
                <span class="item-type-badge ${isLost ? 'badge-lost' : 'badge-found'}">${isLost ? 'LOST ITEM' : 'FOUND ITEM'}</span>
                <span class="item-status-badge status-${item.status}">${item.status.toUpperCase()}</span>
              </div>
            </div>

            <!-- Reporter Card -->
            <div class="reporter-card glass-card">
              <h4>Reported By</h4>
              <div class="reporter-info-row">
                <div class="reporter-avatar-box">
                  ${getIcon('user')}
                </div>
                <div>
                  <div class="reporter-name">${escapeHtml(item.contactName || 'KNUST Student')}</div>
                  <div class="reporter-sub">Campus Member</div>
                </div>
              </div>
              <div class="reporter-contacts">
                ${item.contactPhone ? `<div class="contact-line">${getIcon('phone')} <span>${escapeHtml(item.contactPhone)}</span></div>` : ''}
                <div class="contact-line">${getIcon('calendar')} <span>Reported on ${formatDate(item.createdAt || item.date)}</span></div>
              </div>
            </div>

            <!-- Safety Advice Box -->
            <div class="safety-box glass-card">
              <div class="safety-title">${getIcon('shield')} KNUST Safe Handover Rules</div>
              <p class="safety-text">
                For your safety, meet in well-lit public campus hubs such as the <strong>KNUST Security Directorate</strong> or <strong>Prempeh II Library entrance</strong>. Never meet alone at night.
              </p>
            </div>
          </div>

          <!-- Right Column: Details & Claim CTA -->
          <div class="item-detail-right">
            <div class="detail-info-card glass-card">
              <div class="detail-category-tag">${escapeHtml(item.category || 'General Item')}</div>
              <h1 class="detail-title">${escapeHtml(item.title)}</h1>

              <div class="detail-quick-specs">
                <div class="spec-chip">
                  <span class="spec-label">Campus Location:</span>
                  <span class="spec-val">${getIcon('mapPin')} ${escapeHtml(item.location || 'KNUST')}</span>
                </div>
                <div class="spec-chip">
                  <span class="spec-label">Date Noted:</span>
                  <span class="spec-val">${getIcon('calendar')} ${formatDate(item.date)}</span>
                </div>
              </div>

              <div class="detail-section">
                <h3>Detailed Physical Description</h3>
                <p class="detail-description-text">${escapeHtml(item.description || 'No additional description provided.')}</p>
              </div>

              <!-- Action Bar -->
              <div class="detail-actions-bar">
                ${item.status === 'open' && !isOwner ? `
                  <button class="btn btn-primary btn-lg btn-block" id="claim-item-btn">
                    ${getIcon('lock')} Claim This ${isLost ? 'Found Item' : 'Belonging'}
                  </button>
                ` : ''}

                ${isOwner && item.status === 'open' ? `
                  <button class="btn btn-success btn-lg btn-block" id="resolve-item-btn">
                    ${getIcon('check')} Mark as Returned / Resolved
                  </button>
                ` : ''}

                ${item.status !== 'open' ? `
                  <div class="resolved-notice-box">
                    ${getIcon('check')} This item has been marked as <strong>${item.status.toUpperCase()}</strong>.
                  </div>
                ` : ''}
              </div>
            </div>

            <!-- AI Smart Match Card -->
            <div class="smart-matches-card glass-card">
              <div class="smart-card-header">
                ${getIcon('sparkles')}
                <h3>AI Smart Match Recommendations</h3>
              </div>
              <p class="smart-card-desc">
                Our algorithm compared this record with other reports across KNUST:
              </p>

              ${smartMatches.length === 0 ? `
                <div class="smart-empty">
                  No reciprocal match found yet. We will notify you once a student submits a corresponding record.
                </div>
              ` : `
                <div class="smart-matches-list">
                  ${smartMatches.map(m => `
                    <div class="smart-match-row glass-card" onclick="window.location.hash='#item/${m.item.id}'">
                      <img src="${m.item.imageUrl}" class="smart-thumb" alt="${escapeHtml(m.item.title)}" />
                      <div class="smart-info">
                        <div class="smart-title">${escapeHtml(m.item.title)}</div>
                        <div class="smart-loc">${getIcon('mapPin')} ${escapeHtml(m.item.location)} • ${formatDate(m.item.date)}</div>
                      </div>
                      <div class="smart-score-pill ${m.score >= 80 ? 'score-high' : 'score-med'}">
                        ${m.score}% Match
                      </div>
                    </div>
                  `).join('')}
                </div>
              `}
            </div>
          </div>
        </div>
      </div>
    `;

    // Action handlers
    const claimBtn = document.getElementById('claim-item-btn');
    if (claimBtn) {
      claimBtn.addEventListener('click', () => {
        openClaimModal(item);
      });
    }

    const resolveBtn = document.getElementById('resolve-item-btn');
    if (resolveBtn) {
      resolveBtn.addEventListener('click', () => {
        item.status = 'returned';
        saveStore(store);
        showToast('Item status updated to Returned!', 'success');
        renderItemDetail(item.id);
      });
    }
  }

  // -------------------------------------------------------------
  // 13. ANTI-FRAUD CLAIM MODAL
  // -------------------------------------------------------------
  function openClaimModal(item) {
    const user = getCurrentUser();
    let container = document.getElementById('modal-container');
    if (!container) return;

    container.innerHTML = `
      <div class="modal-backdrop animate-fade-in" id="claim-modal-backdrop">
        <div class="modal-dialog glass-card-elevated animate-scale-up" onclick="event.stopPropagation()">
          <div class="modal-header">
            <div>
              <div class="badge badge-gold">${getIcon('shield')} Anti-Fraud Verification</div>
              <h2 class="modal-title">Claim Item: ${escapeHtml(item.title)}</h2>
            </div>
            <button class="modal-close-btn" id="modal-close-btn">${getIcon('x')}</button>
          </div>

          <div class="modal-body">
            <div class="claim-notice">
              <strong>Notice to Student:</strong> To deter fraudulent claims, you must provide confidential proof of ownership that only the genuine owner would know (e.g., lock screen wallpaper, serial number, internal inscription, scratch locations).
            </div>

            <form id="claim-form">
              <div class="form-group">
                <label>Confidential Proof Description <span class="text-danger">*</span> (Min 20 characters)</label>
                <textarea id="claim-proof-text" class="form-control" rows="3" placeholder="Describe confidential identifiers (e.g. 'There is a scratch under the battery door and the wallpaper is my dog Rex')..."></textarea>
                <div class="char-counter" id="claim-char-count">0 / 20 characters minimum</div>
              </div>

              <div class="form-group">
                <label>Serial Number or Engraved Initials (Optional)</label>
                <input type="text" id="claim-serial-input" class="form-control" placeholder="e.g. SN: W3094892 or 'KM' carved on edge" />
              </div>

              <div class="form-group">
                <label>Preferred Official Handover Location</label>
                <select id="claim-location-select" class="form-control">
                  <option value="KNUST Security Directorate Main Office">KNUST Security Directorate Main Office</option>
                  <option value="Prempeh II Library Security Desk">Prempeh II Library Security Desk</option>
                  <option value="Unity Hall Porter's Lodge">Unity Hall Porter's Lodge</option>
                  <option value="Africa Hall Porter's Lodge">Africa Hall Porter's Lodge</option>
                  <option value="SRC Union Secretariat">SRC Union Secretariat</option>
                </select>
              </div>

              <div class="form-group">
                <label>Your Contact Phone Number</label>
                <input type="text" id="claim-phone-input" class="form-control" value="${escapeHtml(user.phone || '+233 24 123 4567')}" />
              </div>

              <div class="modal-footer">
                <button type="button" class="btn btn-secondary" id="claim-cancel-btn">Cancel</button>
                <button type="submit" class="btn btn-primary" id="claim-submit-btn" disabled>
                  Submit Verification Claim
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    const close = () => {
      container.innerHTML = '';
    };

    document.getElementById('modal-close-btn').addEventListener('click', close);
    document.getElementById('claim-cancel-btn').addEventListener('click', close);
    document.getElementById('claim-modal-backdrop').addEventListener('click', close);

    const proofInput = document.getElementById('claim-proof-text');
    const charCount = document.getElementById('claim-char-count');
    const submitBtn = document.getElementById('claim-submit-btn');

    proofInput.addEventListener('input', () => {
      const len = proofInput.value.trim().length;
      charCount.textContent = `${len} / 20 characters minimum`;
      if (len >= 20) {
        charCount.style.color = 'var(--primary)';
        submitBtn.disabled = false;
      } else {
        charCount.style.color = 'var(--gold)';
        submitBtn.disabled = true;
      }
    });

    document.getElementById('claim-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const proof = proofInput.value.trim();
      const serial = document.getElementById('claim-serial-input').value.trim();
      const location = document.getElementById('claim-location-select').value;
      const phone = document.getElementById('claim-phone-input').value.trim();

      if (proof.length < 20) {
        showToast('Please provide at least 20 characters of secret proof', 'error');
        return;
      }

      const store = getStore();
      const newClaim = {
        id: `claim-${Date.now()}`,
        itemId: item.id,
        claimantId: user.id,
        claimantName: user.name,
        claimantPhone: phone,
        status: 'pending',
        proofDetails: proof,
        serialNumber: serial,
        meetingLocation: location,
        createdAt: new Date().toISOString()
      };

      store.claims = store.claims || [];
      store.claims.push(newClaim);

      // Add notification for admins
      store.notifications = store.notifications || [];
      store.notifications.push({
        id: `notif-${Date.now()}`,
        userId: 'u-admin-1',
        title: 'New Claim Awaiting Review',
        message: `${user.name} filed a verification claim for '${item.title}'`,
        read: false,
        createdAt: new Date().toISOString()
      });

      saveStore(store);
      close();
      showToast('Verification claim submitted! Check My Activity for admin updates.', 'success', 4500);
      window.location.hash = '#activity';
    });
  }

  // -------------------------------------------------------------
  // 14. VIEW: REPORT NEW ITEM (#post)
  // -------------------------------------------------------------
  function renderPost() {
    const main = document.getElementById('main-content');
    const user = getCurrentUser();

    main.innerHTML = `
      <div class="page-container animate-fade-in">
        <div class="post-form-card glass-card-elevated">
          <div class="post-header text-center">
            <h1 class="page-title">Report an Item</h1>
            <p class="page-subtitle">Help reunite lost property by providing accurate details and photos.</p>
          </div>

          <!-- Type Selection Toggle -->
          <div class="post-type-toggle">
            <button class="post-toggle-btn active" id="post-type-lost" data-type="lost">
              🔴 I Lost an Item
            </button>
            <button class="post-toggle-btn" id="post-type-found" data-type="found">
              🟢 I Found an Item
            </button>
          </div>

          <form id="post-item-form" class="post-form">
            <div class="form-row">
              <div class="form-group flex-1">
                <label>Item Name / Title <span class="text-danger">*</span></label>
                <input type="text" id="post-title" class="form-control" placeholder="e.g. Casio fx-991EX Calculator, Student ID Card..." required />
              </div>

              <div class="form-group flex-1">
                <label>Category <span class="text-danger">*</span></label>
                <select id="post-category" class="form-control" required>
                  <option value="">Select Category</option>
                  <option value="Calculator">Calculator</option>
                  <option value="ID & Cards">ID & Cards</option>
                  <option value="Electronics">Electronics / Phones / Laptops</option>
                  <option value="Books & Academic">Books & Academic Supplies</option>
                  <option value="Bags">Bags / Backpacks</option>
                  <option value="Keys">Keys</option>
                  <option value="Accessories">Jewelry & Accessories</option>
                  <option value="Others">Others</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group flex-1">
                <label>Campus Location <span class="text-danger">*</span></label>
                <select id="post-location" class="form-control" required>
                  <option value="">Select KNUST Spot</option>
                  <option value="Engineering Block B">Engineering Block B</option>
                  <option value="Prempeh II Library">Prempeh II Library</option>
                  <option value="KNUST Commercial Area">KNUST Commercial Area</option>
                  <option value="Unity Hall (Conti)">Unity Hall (Conti)</option>
                  <option value="Africa Hall">Africa Hall</option>
                  <option value="Independence Hall">Independence Hall</option>
                  <option value="Queens Hall">Queens Hall</option>
                  <option value="Great Hall Complex">Great Hall Complex</option>
                  <option value="College of Science">College of Science</option>
                  <option value="KNUST Business School (KSB)">KNUST Business School (KSB)</option>
                  <option value="Casely Hayford Building">Casely Hayford Building</option>
                  <option value="Brunei Complex">Brunei Complex</option>
                  <option value="Sports Stadium">Sports Stadium</option>
                </select>
              </div>

              <div class="form-group flex-1">
                <label>Date Lost / Found <span class="text-danger">*</span></label>
                <input type="date" id="post-date" class="form-control" value="${new Date().toISOString().split('T')[0]}" required />
              </div>
            </div>

            <div class="form-group">
              <label>Detailed Description & Identifying Marks <span class="text-danger">*</span></label>
              <textarea id="post-desc" class="form-control" rows="4" placeholder="Mention color, brand, condition, room number, or distinct features..." required></textarea>
            </div>

            <!-- Canvas Photo Upload Zone -->
            <div class="form-group">
              <label>Attach Item Photo (Auto-compressed client-side)</label>
              <div class="drop-zone" id="post-drop-zone">
                <input type="file" id="post-file-input" accept="image/*" class="file-hidden" />
                <div class="drop-zone-prompt" id="drop-zone-prompt">
                  <div class="drop-icon">${getIcon('upload')}</div>
                  <div class="drop-text"><strong>Click to upload</strong> or drag & drop a photo</div>
                  <div class="drop-sub">PNG, JPG, WEBP • Automatically optimized under 150KB</div>
                </div>
                <div class="image-preview-container hide" id="image-preview-container">
                  <img id="image-preview-el" class="image-preview" src="" alt="Preview" />
                  <div class="preview-actions">
                    <span id="preview-size-badge" class="badge badge-green">Optimized</span>
                    <button type="button" class="btn btn-sm btn-danger" id="remove-image-btn">${getIcon('x')} Remove</button>
                  </div>
                </div>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group flex-1">
                <label>Contact Person</label>
                <input type="text" id="post-contact-name" class="form-control" value="${escapeHtml(user.name)}" required />
              </div>

              <div class="form-group flex-1">
                <label>Contact Phone Number</label>
                <input type="text" id="post-contact-phone" class="form-control" value="${escapeHtml(user.phone || '+233 24 123 4567')}" required />
              </div>
            </div>

            <button type="submit" class="btn btn-primary btn-lg btn-block mt-4" id="post-submit-btn">
              Publish Campus Report
            </button>
          </form>
        </div>
      </div>
    `;

    // Type toggle
    let itemType = 'lost';
    const lostBtn = document.getElementById('post-type-lost');
    const foundBtn = document.getElementById('post-type-found');

    lostBtn.addEventListener('click', () => {
      lostBtn.classList.add('active');
      foundBtn.classList.remove('active');
      itemType = 'lost';
    });

    foundBtn.addEventListener('click', () => {
      foundBtn.classList.add('active');
      lostBtn.classList.remove('active');
      itemType = 'found';
    });

    // File upload & canvas compression
    let compressedImageUrl = null;
    const dropZone = document.getElementById('post-drop-zone');
    const fileInput = document.getElementById('post-file-input');
    const promptEl = document.getElementById('drop-zone-prompt');
    const previewContainer = document.getElementById('image-preview-container');
    const previewEl = document.getElementById('image-preview-el');
    const sizeBadge = document.getElementById('preview-size-badge');
    const removeBtn = document.getElementById('remove-image-btn');

    dropZone.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      try {
        promptEl.classList.add('hide');
        previewContainer.classList.remove('hide');
        sizeBadge.textContent = 'Compressing...';

        const dataUrl = await compressImageFile(file);
        compressedImageUrl = dataUrl;
        previewEl.src = dataUrl;

        // Calculate approximate size in KB
        const kb = Math.round((dataUrl.length * 3) / 4 / 1024);
        sizeBadge.textContent = `Optimized: ${kb} KB`;
        showToast(`Image compressed to ${kb} KB ready for instant local storage!`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
        promptEl.classList.remove('hide');
        previewContainer.classList.add('hide');
      }
    });

    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      compressedImageUrl = null;
      fileInput.value = '';
      previewContainer.classList.add('hide');
      promptEl.classList.remove('hide');
    });

    // Submit handler
    document.getElementById('post-item-form').addEventListener('submit', (e) => {
      e.preventDefault();

      const title = document.getElementById('post-title').value.trim();
      const category = document.getElementById('post-category').value;
      const location = document.getElementById('post-location').value;
      const date = document.getElementById('post-date').value;
      const description = document.getElementById('post-desc').value.trim();
      const contactName = document.getElementById('post-contact-name').value.trim();
      const contactPhone = document.getElementById('post-contact-phone').value.trim();

      const defaultPlaceholder = itemType === 'lost'
        ? 'https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?auto=format&fit=crop&w=600&q=80'
        : 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=600&q=80';

      const store = getStore();
      const newItemId = `item-${Date.now()}`;
      const newItem = {
        id: newItemId,
        type: itemType,
        title,
        category,
        location,
        date,
        status: 'open',
        description,
        imageUrl: compressedImageUrl || defaultPlaceholder,
        userId: user.id,
        contactName,
        contactPhone,
        createdAt: new Date().toISOString()
      };

      store.items = store.items || [];
      store.items.push(newItem);
      saveStore(store);

      showToast(`Item successfully posted!`, 'success', 3500);
      window.location.hash = `#item/${newItemId}`;
    });
  }

  // -------------------------------------------------------------
  // 15. VIEW: MY ACTIVITY (#activity)
  // -------------------------------------------------------------
  function renderActivity() {
    const main = document.getElementById('main-content');
    const store = getStore();
    const user = getCurrentUser();

    const myItems = (store.items || []).filter(i => i.userId === user.id);
    const myClaims = (store.claims || []).filter(c => c.claimantId === user.id);
    
    // Smart match alerts for this user's lost items
    const smartAlerts = [];
    myItems.filter(i => i.type === 'lost').forEach(lostItem => {
      const matches = findSmartMatches(lostItem, store.items || []);
      matches.forEach(m => {
        smartAlerts.push({ lostItem, foundItem: m.item, score: m.score });
      });
    });

    main.innerHTML = `
      <div class="page-container animate-fade-in">
        <!-- User Profile Card -->
        <div class="profile-card glass-card-elevated">
          <img src="${user.avatar}" class="profile-avatar" alt="${escapeHtml(user.name)}" />
          <div class="profile-info">
            <h1 class="profile-name">${escapeHtml(user.name)}</h1>
            <div class="profile-sub">${escapeHtml(user.department || 'KNUST')} • <span class="text-gold">${escapeHtml(user.hall || 'Campus')}</span></div>
            <div class="profile-meta">
              <span>${getIcon('mail')} ${escapeHtml(user.email)}</span>
              <span>${getIcon('phone')} ${escapeHtml(user.phone || '+233 24 000 0000')}</span>
            </div>
          </div>
          <div class="profile-role-badge">
            <span class="badge ${user.role === 'admin' ? 'badge-gold' : 'badge-green'}">${user.role.toUpperCase()}</span>
          </div>
        </div>

        <!-- Activity Tabs -->
        <div class="activity-tabs-bar glass-card">
          <button class="activity-tab active" data-tab="tab-items">
            My Reported Items (${myItems.length})
          </button>
          <button class="activity-tab" data-tab="tab-claims">
            My Claims (${myClaims.length})
          </button>
          <button class="activity-tab" data-tab="tab-alerts">
            Smart Matches (${smartAlerts.length})
          </button>
        </div>

        <!-- Tab 1: My Reported Items -->
        <div class="tab-content" id="tab-items">
          ${myItems.length === 0 ? `
            <div class="empty-state glass-card">
              <h3>You have not reported any items yet</h3>
              <p>When you lose or find property on campus, report it here.</p>
              <a href="#post" class="btn btn-primary mt-3">${getIcon('plus')} Report an Item</a>
            </div>
          ` : `
            <div class="items-grid">
              ${myItems.map(item => renderItemCard(item)).join('')}
            </div>
          `}
        </div>

        <!-- Tab 2: My Claims -->
        <div class="tab-content hide" id="tab-claims">
          ${myClaims.length === 0 ? `
            <div class="empty-state glass-card">
              <h3>No claims submitted</h3>
              <p>Browse found items and submit ownership verification proof to claim them.</p>
              <a href="#browse" class="btn btn-secondary mt-3">Browse Directory</a>
            </div>
          ` : `
            <div class="claims-list">
              ${myClaims.map(claim => {
                const item = (store.items || []).find(i => i.id === claim.itemId);
                let badgeClass = 'badge-gold';
                if (claim.status === 'approved') badgeClass = 'badge-green';
                if (claim.status === 'rejected') badgeClass = 'badge-danger';

                return `
                  <div class="claim-record-card glass-card">
                    <div class="claim-record-header">
                      <div>
                        <h3>Claim for: ${escapeHtml(item ? item.title : 'Item #' + claim.itemId)}</h3>
                        <div class="claim-date">Filed on ${formatDate(claim.createdAt)}</div>
                      </div>
                      <span class="badge ${badgeClass}">${(claim.status || 'pending').toUpperCase()}</span>
                    </div>
                    <div class="claim-record-body">
                      <div class="claim-field"><strong>Your Secret Proof:</strong> ${escapeHtml(claim.proofDetails)}</div>
                      ${claim.serialNumber ? `<div class="claim-field"><strong>Serial / ID:</strong> ${escapeHtml(claim.serialNumber)}</div>` : ''}
                      <div class="claim-field"><strong>Handover Location:</strong> ${escapeHtml(claim.meetingLocation || 'Security Directorate')}</div>
                      ${claim.adminNotes ? `<div class="claim-admin-notes"><strong>Admin Feedback:</strong> ${escapeHtml(claim.adminNotes)}</div>` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>

        <!-- Tab 3: Smart Matches -->
        <div class="tab-content hide" id="tab-alerts">
          ${smartAlerts.length === 0 ? `
            <div class="empty-state glass-card">
              <h3>No AI Smart Matches found yet</h3>
              <p>As soon as a matching found item is logged anywhere on campus, it will appear here.</p>
            </div>
          ` : `
            <div class="smart-alerts-list">
              ${smartAlerts.map(alert => `
                <div class="smart-alert-card glass-card">
                  <div class="smart-alert-header">
                    <span class="badge badge-gold">${getIcon('sparkles')} ${alert.score}% Probability Match</span>
                    <a href="#item/${alert.foundItem.id}" class="btn btn-sm btn-primary">View Found Item</a>
                  </div>
                  <div class="smart-alert-comparison">
                    <div class="match-col">
                      <span class="match-label">Your Lost Report:</span>
                      <h4>${escapeHtml(alert.lostItem.title)}</h4>
                      <p>${escapeHtml(alert.lostItem.location)} • ${formatDate(alert.lostItem.date)}</p>
                    </div>
                    <div class="match-arrow">➔</div>
                    <div class="match-col">
                      <span class="match-label">Corresponding Found Item:</span>
                      <h4>${escapeHtml(alert.foundItem.title)}</h4>
                      <p>${escapeHtml(alert.foundItem.location)} • ${formatDate(alert.foundItem.date)}</p>
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;

    // Tab switcher
    document.querySelectorAll('.activity-tab').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        document.querySelectorAll('.activity-tab').forEach(b => b.classList.remove('active'));
        tabBtn.classList.add('active');

        const targetId = tabBtn.getAttribute('data-tab');
        document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hide'));
        const targetContent = document.getElementById(targetId);
        if (targetContent) targetContent.classList.remove('hide');
      });
    });
  }

  // -------------------------------------------------------------
  // 16. VIEW: ADMIN PANEL (#admin)
  // -------------------------------------------------------------
  function renderAdmin() {
    const main = document.getElementById('main-content');
    const store = getStore();
    const user = getCurrentUser();

    // If user is not admin, show friendly banner + quick switcher
    const isAdmin = user.role === 'admin';
    const items = store.items || [];
    const claims = store.claims || [];
    const pendingClaims = claims.filter(c => c.status === 'pending');
    const approvedClaims = claims.filter(c => c.status === 'approved');

    main.innerHTML = `
      <div class="page-container animate-fade-in">
        <div class="admin-header-row">
          <div>
            <div class="badge badge-gold">${getIcon('shield')} KNUST Security & SRC Verification Desk</div>
            <h1 class="page-title">Admin Management Console</h1>
          </div>
          <button class="btn btn-secondary btn-sm" id="reset-db-btn">
            ${getIcon('refresh')} Reset All Demo Data
          </button>
        </div>

        ${!isAdmin ? `
          <div class="admin-warning-banner glass-card">
            <div>
              <h3>Currently in Student Mode (${escapeHtml(user.name)})</h3>
              <p>You can browse the admin desk, or switch to an official Security Admin persona with 1 click.</p>
            </div>
            <button class="btn btn-primary" id="switch-admin-persona-btn">Switch to Security Admin</button>
          </div>
        ` : ''}

        <!-- Admin Stats -->
        <div class="stats-grid">
          <div class="stat-card glass-card">
            <div class="stat-num text-primary">${items.length}</div>
            <div class="stat-label">Total Campus Listings</div>
          </div>
          <div class="stat-card glass-card">
            <div class="stat-num text-gold">${pendingClaims.length}</div>
            <div class="stat-label">Pending Claim Reviews</div>
          </div>
          <div class="stat-card glass-card">
            <div class="stat-num text-emerald">${approvedClaims.length}</div>
            <div class="stat-label">Verified & Approved</div>
          </div>
          <div class="stat-card glass-card">
            <div class="stat-num text-cyan">98.4%</div>
            <div class="stat-label">Verification Accuracy</div>
          </div>
        </div>

        <!-- Claims Queue Section -->
        <div class="admin-section glass-card">
          <div class="admin-section-header">
            <h2>Claims Verification Queue (${pendingClaims.length} Awaiting Decision)</h2>
            <p>Compare claimant's confidential proof with original item records before approving handover.</p>
          </div>

          ${pendingClaims.length === 0 ? `
            <div class="empty-state">
              <div class="empty-icon">${getIcon('check')}</div>
              <h3>Queue is clear!</h3>
              <p>All student property claims have been reviewed.</p>
            </div>
          ` : `
            <div class="claims-queue-list">
              ${pendingClaims.map(claim => {
                const item = items.find(i => i.id === claim.itemId);
                return `
                  <div class="admin-claim-card glass-card-elevated" id="admin-claim-${claim.id}">
                    <div class="admin-claim-header">
                      <div>
                        <h3>Claim for: ${escapeHtml(item ? item.title : 'Item #' + claim.itemId)}</h3>
                        <div class="claim-claimant-info">
                          Claimant: <strong>${escapeHtml(claim.claimantName)}</strong> • Phone: <strong>${escapeHtml(claim.claimantPhone)}</strong>
                        </div>
                      </div>
                      <span class="badge badge-gold">PENDING REVIEW</span>
                    </div>

                    <div class="admin-claim-comparison">
                      <div class="comparison-box">
                        <span class="comp-label">Item Public Description:</span>
                        <p>${escapeHtml(item ? item.description : 'N/A')}</p>
                      </div>
                      <div class="comparison-box comp-proof">
                        <span class="comp-label">Claimant's Confidential Proof:</span>
                        <p><strong>"${escapeHtml(claim.proofDetails)}"</strong></p>
                        ${claim.serialNumber ? `<div class="mt-1">Serial/Initials: <code>${escapeHtml(claim.serialNumber)}</code></div>` : ''}
                      </div>
                    </div>

                    <div class="admin-claim-actions">
                      <div class="handover-spot">
                        ${getIcon('mapPin')} Handover Spot: <strong>${escapeHtml(claim.meetingLocation || 'Security Desk')}</strong>
                      </div>
                      <div class="decision-buttons">
                        <button class="btn btn-sm btn-danger reject-claim-btn" data-claim-id="${claim.id}">Reject Claim</button>
                        <button class="btn btn-sm btn-success approve-claim-btn" data-claim-id="${claim.id}">Approve & Release</button>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>

        <!-- Manage Items Table -->
        <div class="admin-section glass-card mt-5">
          <div class="admin-section-header">
            <h2>Campus Postings Directory Management</h2>
            <p>Direct control to update statuses or delete obsolete records.</p>
          </div>

          <div class="table-responsive">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${items.map(item => `
                  <tr>
                    <td><strong>${escapeHtml(item.title)}</strong></td>
                    <td><span class="badge ${item.type === 'lost' ? 'badge-lost' : 'badge-found'}">${item.type.toUpperCase()}</span></td>
                    <td>${escapeHtml(item.category)}</td>
                    <td>${escapeHtml(item.location)}</td>
                    <td>${formatDate(item.date)}</td>
                    <td><span class="item-status-badge status-${item.status}">${item.status}</span></td>
                    <td>
                      <button class="btn-icon btn-sm delete-item-btn" data-item-id="${item.id}" title="Delete Item">
                        ${getIcon('x')}
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    // Persona switch
    const switchBtn = document.getElementById('switch-admin-persona-btn');
    if (switchBtn) {
      switchBtn.addEventListener('click', () => {
        const secAdmin = store.users.find(u => u.role === 'admin') || store.users[4];
        if (secAdmin) {
          setCurrentUser(secAdmin);
          showToast(`Switched to ${secAdmin.name}!`, 'success');
          renderNavbar();
          renderAdmin();
        }
      });
    }

    // Reset DB
    const resetBtn = document.getElementById('reset-db-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to reset all data back to the default KNUST demo catalog?')) {
          localStorage.removeItem(DB_KEY);
          showToast('Database reset to fresh demo state!', 'success');
          renderNavbar();
          router();
        }
      });
    }

    // Approve claim
    document.querySelectorAll('.approve-claim-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const claimId = btn.getAttribute('data-claim-id');
        const claim = store.claims.find(c => c.id === claimId);
        if (!claim) return;

        claim.status = 'approved';
        claim.adminNotes = 'Verified by KNUST Security Services. Ready for in-person pickup with student ID.';

        // Mark item as claimed
        const item = store.items.find(i => i.id === claim.itemId);
        if (item) item.status = 'claimed';

        saveStore(store);
        showToast(`Claim approved! Item marked as Claimed.`, 'success');
        renderAdmin();
      });
    });

    // Reject claim
    document.querySelectorAll('.reject-claim-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const claimId = btn.getAttribute('data-claim-id');
        const reason = prompt('Enter rejection reason for student (e.g. Secret proof did not match recorded item):', 'Confidential markings provided did not match physical item.');
        if (!reason) return;

        const claim = store.claims.find(c => c.id === claimId);
        if (!claim) return;

        claim.status = 'rejected';
        claim.adminNotes = reason;

        saveStore(store);
        showToast('Claim rejected.', 'info');
        renderAdmin();
      });
    });

    // Delete item
    document.querySelectorAll('.delete-item-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const itemId = btn.getAttribute('data-item-id');
        if (confirm('Delete this campus post permanently?')) {
          store.items = store.items.filter(i => i.id !== itemId);
          saveStore(store);
          showToast('Item deleted.', 'info');
          renderAdmin();
        }
      });
    });
  }

  // -------------------------------------------------------------
  // 17. ROUTER
  // -------------------------------------------------------------
  function router() {
    renderNavbar();
    renderFooter();

    const rawHash = window.location.hash || '#home';
    const cleanHash = rawHash.split('?')[0];

    if (cleanHash === '#home' || cleanHash === '' || cleanHash === '#') {
      renderHome();
    } else if (cleanHash === '#browse') {
      renderBrowse();
    } else if (cleanHash.startsWith('#item/')) {
      const id = cleanHash.replace('#item/', '');
      renderItemDetail(id);
    } else if (cleanHash === '#post') {
      renderPost();
    } else if (cleanHash === '#activity') {
      renderActivity();
    } else if (cleanHash === '#admin') {
      renderAdmin();
    } else {
      renderHome();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // -------------------------------------------------------------
  // 18. INITIALIZATION
  // -------------------------------------------------------------
  window.addEventListener('hashchange', router);
  document.addEventListener('DOMContentLoaded', () => {
    getStore();
    getCurrentUser();
    router();
  });
})();
