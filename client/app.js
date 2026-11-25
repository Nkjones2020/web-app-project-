/**
 * KNUST FindIt - Pure Vanilla HTML, CSS & JavaScript Client
 * Campus Lost & Found Platform for Kwame Nkrumah University of Science and Technology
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
      if (saved) {
        const parsed = JSON.parse(saved);
        // Auto-heal broken Unsplash URLs from old cache
        if (parsed && parsed.items) {
          let healed = false;
          parsed.items.forEach(i => {
            if (!i.imageUrl || i.imageUrl.includes('1607344645866')) {
              i.imageUrl = 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80';
              healed = true;
            }
          });
          if (healed) saveStore(parsed);
        }
        return parsed;
      }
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
    mapPin: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>',
    calendar: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>',
    user: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>',
    sparkles: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"></path></svg>',
    arrowLeft: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>',
    upload: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>',
    phone: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>',
    mail: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>',
    info: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>',
    lock: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>',
    refresh: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>',
    chevronRight: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>'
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
    if (itemA.type === itemB.type) return 0;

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

    // 4. Keywords & Identifying Marks (20 pts)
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
      <div class="navbar-wrapper">
        <div class="container">
          <div class="nav-container">
            <!-- Brand Logo -->
            <a href="#home" class="brand-logo">
              <div class="brand-crest">
                <span class="crest-knust">KNUST</span>
                <span class="crest-sub">FindIt</span>
              </div>
              <div class="brand-text">
                <div class="brand-title">KNUST FindIt</div>
                <div class="brand-sub">Campus Lost & Found</div>
              </div>
            </a>

            <!-- Nav Links -->
            <nav class="nav-links">
              <a href="#home" class="nav-link ${currentHash === '#home' || currentHash === '' ? 'active' : ''}">Home</a>
              <a href="#browse" class="nav-link ${currentHash === '#browse' ? 'active' : ''}">Browse Items</a>
              <a href="#post" class="nav-link ${currentHash === '#post' ? 'active' : ''}">+ Report Item</a>
              <a href="#activity" class="nav-link ${currentHash === '#activity' ? 'active' : ''}">My Activity</a>
              <a href="#admin" class="nav-link admin-pill ${currentHash === '#admin' ? 'active' : ''}">
                ${getIcon('shield')} Admin Desk
              </a>
            </nav>

            <!-- Nav Actions -->
            <div class="nav-actions">
              <!-- Persona Switcher -->
              <div class="dropdown-wrapper">
                <button class="btn btn-secondary btn-sm" id="persona-toggle-btn" title="Switch Demo Persona" style="display:flex;align-items:center;gap:0.45rem;border-radius:9999px;">
                  <img src="${user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}" class="user-avatar-xs" alt="${escapeHtml(user.name)}" />
                  <span style="font-weight:700;font-size:0.85rem;">${user.name.split(' ')[0]}</span>
                  <span class="badge ${user.role === 'admin' ? 'badge-claimed' : 'badge-open'}" style="font-size:0.68rem;padding:0.18rem 0.45rem;">${user.role}</span>
                </button>

                <div class="dropdown-panel switcher-panel" id="persona-menu" style="display:none;">
                  <div class="dropdown-header">
                    <span>Quick Demo Persona</span>
                  </div>
                  <div class="switcher-list">
                    ${store.users.map(u => `
                      <button class="switcher-item ${u.id === user.id ? 'active' : ''}" data-user-id="${u.id}">
                        <div style="display:flex;align-items:center;gap:0.75rem;">
                          <img src="${u.avatar}" class="user-avatar-xs" alt="${escapeHtml(u.name)}" />
                          <div>
                            <strong>${escapeHtml(u.name)}</strong>
                            <span>${escapeHtml(u.department || u.role)} • <span style="color:var(--gold);font-weight:700;">${u.role}</span></span>
                          </div>
                        </div>
                      </button>
                    `).join('')}
                  </div>
                </div>
              </div>

              <!-- Notifications Bell -->
              <button class="btn-icon" id="notif-toggle-btn" title="Notifications">
                ${getIcon('bell')}
                ${unreadCount > 0 ? `<span class="notification-badge">${unreadCount}</span>` : ''}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Dropdown toggles
    const personaBtn = document.getElementById('persona-toggle-btn');
    const personaMenu = document.getElementById('persona-menu');
    if (personaBtn && personaMenu) {
      personaBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = personaMenu.style.display === 'block';
        personaMenu.style.display = isOpen ? 'none' : 'block';
        personaMenu.classList.toggle('open', !isOpen);
      });
    }

    document.querySelectorAll('.switcher-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const uid = btn.getAttribute('data-user-id');
        const targetUser = store.users.find(u => u.id === uid);
        if (targetUser) {
          setCurrentUser(targetUser);
          showToast(`Switched persona to ${targetUser.name} (${targetUser.role})`, 'success');
          if (personaMenu) {
            personaMenu.style.display = 'none';
            personaMenu.classList.remove('open');
          }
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

    document.addEventListener('click', (e) => {
      if (personaMenu && !personaMenu.contains(e.target) && e.target !== personaBtn) {
        personaMenu.style.display = 'none';
        personaMenu.classList.remove('open');
      }
    });
  }

  // -------------------------------------------------------------
  // 8. FOOTER COMPONENT
  // -------------------------------------------------------------
  function renderFooter() {
    const container = document.getElementById('footer-container');
    if (!container) return;
    container.innerHTML = `
      <footer class="footer-wrapper">
        <div class="container">
          <div class="footer-container">
            <div>
              <div class="footer-brand" style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.85rem;">
                ${getIcon('shield')}
                <span>KNUST FindIt</span>
              </div>
              <p style="font-size:0.88rem;line-height:1.6;color:#94a3b8;max-width:320px;">
                The official centralized lost-and-found platform designed specifically for students, staff, and faculty of Kwame Nkrumah University of Science & Technology, Kumasi.
              </p>
              <div style="margin-top:1rem;font-size:0.8rem;color:#f59e0b;font-weight:700;">CSM 399 Course Project • 2026/2027</div>
            </div>

            <div>
              <h4 style="color:#ffffff;margin-bottom:1rem;font-size:0.95rem;">Quick Links</h4>
              <ul style="list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:0.6rem;font-size:0.88rem;">
                <li><a href="#home" style="color:#94a3b8;text-decoration:none;">Home</a></li>
                <li><a href="#browse" style="color:#94a3b8;text-decoration:none;">Browse Lost & Found</a></li>
                <li><a href="#post" style="color:#94a3b8;text-decoration:none;">Report New Item</a></li>
                <li><a href="#activity" style="color:#94a3b8;text-decoration:none;">My Claims & Activity</a></li>
                <li><a href="#admin" style="color:#94a3b8;text-decoration:none;">Admin Verification Desk</a></li>
              </ul>
            </div>

            <div>
              <h4 style="color:#ffffff;margin-bottom:1rem;font-size:0.95rem;">KNUST Safety Network</h4>
              <p style="font-size:0.86rem;color:#94a3b8;margin-bottom:0.5rem;"><strong>Security Directorate:</strong> +233 32 206 0000</p>
              <p style="font-size:0.86rem;color:#94a3b8;margin-bottom:0.5rem;"><strong>Central Security Desk:</strong> Administration Block Ground Floor</p>
              <p style="font-size:0.86rem;color:#94a3b8;margin-bottom:0.5rem;"><strong>Prempeh II Library:</strong> Main Circulation Desk</p>
              <p style="font-size:0.86rem;color:#94a3b8;"><strong>SRC Secretariat:</strong> Union Building 1st Floor</p>
            </div>
          </div>

          <div style="border-top:1px solid rgba(255,255,255,0.08);padding-top:1.5rem;font-size:0.82rem;color:#64748b;display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;">
            <div>© 2026 KNUST FindIt. Developed for Kwame Nkrumah University of Science and Technology.</div>
            <div>Built with Liquid Glass UI • Safe Student-Verified Handover</div>
          </div>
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
      <div class="container animate-fade-in">
        <!-- Hero Section -->
        <section class="hero-section">
          <div class="hero-badge">
            ${getIcon('sparkles')}
            <span>Official KNUST Campus Lost & Found System</span>
          </div>
          <h1 class="hero-title">
            Never Lose What Matters on <span class="text-gradient">KNUST Campus</span>
          </h1>
          <p class="hero-subtitle">
            A fast, student-first platform connecting lost property with their rightful owners across all colleges, halls of residence, and lecture theatres.
          </p>

          <!-- Search Form -->
          <div class="hero-search-form">
            <span style="color:var(--text-muted);display:flex;align-items:center;margin-right:0.6rem;">${getIcon('search')}</span>
            <input type="text" id="hero-search-input" class="hero-search-input" placeholder="Search by item name (e.g. Casio calculator, Ghana Card, Unity Hall keys...)" />
            <button class="btn btn-primary" id="hero-search-btn">Find Item</button>
          </div>

          <!-- Hero CTA Buttons -->
          <div class="hero-cta-group">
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
          <div class="card stat-card">
            <span class="stat-number stat-open">${items.length}</span>
            <div class="stat-label">Total Items Cataloged</div>
          </div>
          <div class="card stat-card">
            <span class="stat-number stat-claimed">${claimedCount}</span>
            <div class="stat-label">Belongings Reunited</div>
          </div>
          <div class="card stat-card">
            <span class="stat-number stat-returned">${claimsCount}</span>
            <div class="stat-label">Verified Claims Handled</div>
          </div>
          <div class="card stat-card">
            <span class="stat-number" style="color:#0ea5e9;">100%</span>
            <div class="stat-label">KNUST Campus Coverage</div>
          </div>
        </div>

        <!-- Interactive Smart Match Simulator -->
        <section class="card interactive-simulator-card" style="margin:2.5rem 0;">
          <div class="simulator-header">
            <div>
              <div class="badge badge-claimed" style="margin-bottom:0.5rem;">${getIcon('sparkles')} AI Match Simulator</div>
              <h2 style="font-size:1.6rem;font-weight:800;color:var(--dark);">Interactive Smart Match Scoring Engine</h2>
              <p style="color:var(--text-muted);font-size:0.95rem;margin-top:0.25rem;">Adjust parameters below to see how our multi-factor algorithm predicts lost-to-found ownership matches in real time.</p>
            </div>
            <div class="live-score-badge" id="sim-score-badge">
              ${getIcon('sparkles')} <span id="sim-score-display">100%</span> Match
            </div>
          </div>

          <div class="simulator-controls-grid">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">1. Category Match (Weight: 40 pts)</label>
              <select id="sim-cat" class="form-control">
                <option value="40" selected>Exact Category Match (Both 'Calculator' or 'ID') [+40]</option>
                <option value="0">Different Categories [+0]</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">2. Location Proximity (Weight: 25 pts)</label>
              <select id="sim-loc" class="form-control">
                <option value="25" selected>Same Campus Building (e.g. Engineering Block B) [+25]</option>
                <option value="15">Same Campus Zone (e.g. College of Science) [+15]</option>
                <option value="0">Opposite End of Campus [+0]</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">3. Date Window (Weight: 15 pts)</label>
              <select id="sim-date" class="form-control">
                <option value="15" selected>Within 48 Hours [+15]</option>
                <option value="10">Within 5 Days [+10]</option>
                <option value="0">More than 2 Weeks Apart [+0]</option>
              </select>
            </div>
          </div>

          <div style="margin-top:1.25rem;">
            <label class="form-label">4. Physical Characteristics & Secret Markings (Weight: 20 pts)</label>
            <select id="sim-key" class="form-control">
              <option value="20" selected>Multiple Distinct Matching Tokens (e.g. 'Red Tape', 'Carved Initials') [+20]</option>
              <option value="10">Single Matching Keyword [+10]</option>
              <option value="0">No Matching Tokens [+0]</option>
            </select>
          </div>

          <div class="simulator-score-breakdown" style="margin-top:1.5rem;">
            <div class="score-chip">
              <span class="score-chip-val" id="chip-cat" style="color:var(--primary);">40 / 40</span>
              <span class="score-chip-label">Category</span>
            </div>
            <div class="score-chip">
              <span class="score-chip-val" id="chip-loc" style="color:var(--primary);">25 / 25</span>
              <span class="score-chip-label">Location</span>
            </div>
            <div class="score-chip">
              <span class="score-chip-val" id="chip-date" style="color:var(--primary);">15 / 15</span>
              <span class="score-chip-label">Date Window</span>
            </div>
            <div class="score-chip">
              <span class="score-chip-val" id="chip-key" style="color:var(--primary);">20 / 20</span>
              <span class="score-chip-label">Identifying Marks</span>
            </div>
          </div>
        </section>

        <!-- Recent Items Section -->
        <section style="margin:3.5rem 0;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:1.75rem;">
            <div>
              <h2 style="font-size:1.75rem;font-weight:800;color:var(--dark);">Recently Reported Items</h2>
              <p style="color:var(--text-muted);font-size:0.95rem;">Live campus lost and found listings across KNUST</p>
            </div>
            <a href="#browse" class="btn btn-secondary btn-sm">View Full Directory ${getIcon('chevronRight')}</a>
          </div>

          <div class="items-grid">
            ${recentItems.map(item => renderItemCard(item)).join('')}
          </div>
        </section>
      </div>
    `;

    // Search handlers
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

    // Simulator calculation
    const updateSim = () => {
      const c = parseInt(document.getElementById('sim-cat').value, 10);
      const l = parseInt(document.getElementById('sim-loc').value, 10);
      const d = parseInt(document.getElementById('sim-date').value, 10);
      const k = parseInt(document.getElementById('sim-key').value, 10);
      const total = c + l + d + k;

      const scoreEl = document.getElementById('sim-score-display');
      if (scoreEl) scoreEl.textContent = `${total}%`;

      const chipCat = document.getElementById('chip-cat');
      const chipLoc = document.getElementById('chip-loc');
      const chipDate = document.getElementById('chip-date');
      const chipKey = document.getElementById('chip-key');
      if (chipCat) chipCat.textContent = `${c} / 40`;
      if (chipLoc) chipLoc.textContent = `${l} / 25`;
      if (chipDate) chipDate.textContent = `${d} / 15`;
      if (chipKey) chipKey.textContent = `${k} / 20`;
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
      <div class="card item-card" onclick="window.location.hash='#item/${item.id}'" style="cursor:pointer;">
        <div class="item-card-media">
          <img src="${item.imageUrl || 'https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?auto=format&fit=crop&w=600&q=80'}" alt="${escapeHtml(item.title)}" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />
          <div style="position:absolute;top:12px;left:12px;">
            <span class="badge ${isLost ? 'badge-lost' : 'badge-found'}">${isLost ? 'LOST' : 'FOUND'}</span>
          </div>
          <div style="position:absolute;top:12px;right:12px;">
            <span class="badge badge-${item.status}">${item.status.toUpperCase()}</span>
          </div>
        </div>
        <div style="padding:1.35rem;display:flex;flex-direction:column;flex:1;">
          <div style="font-size:0.75rem;font-weight:700;color:var(--gold);text-transform:uppercase;margin-bottom:0.35rem;">
            ${escapeHtml(item.category || 'General')}
          </div>
          <h3 style="font-size:1.1rem;font-weight:800;color:var(--dark);margin-bottom:0.45rem;line-height:1.3;">
            ${escapeHtml(item.title)}
          </h3>
          <p style="font-size:0.86rem;color:var(--text-muted);line-height:1.5;margin-bottom:0.85rem;flex:1;">
            ${escapeHtml(item.description ? item.description.slice(0, 80) + '...' : '')}
          </p>
          <div style="display:flex;flex-direction:column;gap:0.3rem;font-size:0.8rem;color:var(--text-muted);">
            <div style="display:flex;align-items:center;gap:0.4rem;">${getIcon('mapPin')} ${escapeHtml(item.location || 'KNUST Campus')}</div>
            <div style="display:flex;align-items:center;gap:0.4rem;">${getIcon('calendar')} ${formatDate(item.date)}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;padding:0.75rem 1.35rem;border-top:1px solid var(--border);background:rgba(248,250,252,0.6);font-size:0.84rem;">
          <span style="color:var(--text-muted);">By ${escapeHtml((item.contactName || 'Student').split(' ')[0])}</span>
          <span style="font-weight:700;color:var(--primary);display:flex;align-items:center;gap:0.25rem;">Details ${getIcon('chevronRight')}</span>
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
      <div class="container animate-fade-in">
        <div style="margin:2.5rem 0 1.5rem;">
          <h1 style="font-size:2.2rem;font-weight:800;color:var(--dark);">Campus Lost & Found Directory</h1>
          <p style="color:var(--text-muted);font-size:1.05rem;">Search, filter, and discover reported valuables across KNUST.</p>
        </div>

        <!-- Filter Controls -->
        <div class="card" style="padding:1.5rem;margin-bottom:2rem;">
          <div class="search-input-wrap">
            <span class="search-icon">${getIcon('search')}</span>
            <input type="text" id="browse-search-input" class="form-control" placeholder="Search keywords, items, or distinct marks..." value="${escapeHtml(initialQuery)}" />
            ${initialQuery ? `<button class="clear-search-btn" id="browse-clear-search">${getIcon('x')}</button>` : ''}
          </div>

          <div class="filter-row">
            <div class="type-filter-group">
              <button class="type-btn ${initialType === 'all' ? 'active' : ''}" data-type="all">All</button>
              <button class="type-btn ${initialType === 'lost' ? 'active' : ''}" data-type="lost">Lost Only</button>
              <button class="type-btn ${initialType === 'found' ? 'active' : ''}" data-type="found">Found Only</button>
            </div>

            <div class="dropdown-filter">
              <select id="browse-location-select" class="form-control select-control">
                <option value="all">All KNUST Locations</option>
                ${locations.filter(l => l !== 'all').map(loc => `<option value="${escapeHtml(loc)}">${escapeHtml(loc)}</option>`).join('')}
              </select>
            </div>

            <div class="dropdown-filter">
              <select id="browse-status-select" class="form-control select-control">
                <option value="all">All Statuses</option>
                <option value="open">Open (Unclaimed)</option>
                <option value="claimed">Claimed</option>
                <option value="returned">Returned</option>
              </select>
            </div>
          </div>

          <div class="category-chips-row">
            ${categories.map(cat => `
              <button class="cat-chip ${initialCategory.toLowerCase() === cat.toLowerCase() ? 'active' : ''}" data-category="${cat}">
                ${cat === 'all' ? 'All Categories' : cat}
              </button>
            `).join('')}
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.5rem;">
          <div id="results-count-text" style="font-size:0.95rem;color:var(--text-muted);">Showing items...</div>
          <a href="#post" class="btn btn-primary btn-sm">${getIcon('plus')} Post New Item</a>
        </div>

        <div id="browse-items-grid" class="items-grid"></div>
      </div>
    `;

    let currentFilters = {
      query: initialQuery.toLowerCase(),
      type: initialType,
      category: initialCategory.toLowerCase(),
      location: 'all',
      status: 'all'
    };

    function applyFilters() {
      let filtered = items.filter(item => {
        if (currentFilters.query) {
          const haystack = (item.title + ' ' + (item.description || '') + ' ' + (item.category || '') + ' ' + (item.location || '')).toLowerCase();
          if (!haystack.includes(currentFilters.query)) return false;
        }
        if (currentFilters.type !== 'all' && item.type !== currentFilters.type) return false;
        if (currentFilters.category !== 'all' && (item.category || '').toLowerCase() !== currentFilters.category) return false;
        if (currentFilters.location !== 'all' && (item.location || '').toLowerCase() !== currentFilters.location.toLowerCase()) return false;
        if (currentFilters.status !== 'all' && item.status !== currentFilters.status) return false;
        return true;
      });

      const grid = document.getElementById('browse-items-grid');
      const countText = document.getElementById('results-count-text');

      if (countText) {
        countText.innerHTML = `Showing <strong>${filtered.length}</strong> ${filtered.length === 1 ? 'item' : 'items'}`;
      }

      if (!grid) return;
      if (filtered.length === 0) {
        grid.innerHTML = `
          <div class="card empty-state col-span-full" style="padding:3rem;text-align:center;">
            <div class="empty-icon">${getIcon('search')}</div>
            <h3 style="font-size:1.3rem;font-weight:800;color:var(--dark);margin-bottom:0.5rem;">No matching items found</h3>
            <p style="color:var(--text-muted);font-size:0.95rem;">Try adjusting your search terms or relaxing category and location filters.</p>
          </div>
        `;
      } else {
        grid.innerHTML = filtered.map(item => renderItemCard(item)).join('');
      }
    }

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
        <div class="container">
          <div class="card empty-state" style="padding:3rem;text-align:center;margin:3rem 0;">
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

    const safeImageUrl = item.imageUrl && !item.imageUrl.includes('1607344645866')
      ? item.imageUrl
      : 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80';

    main.innerHTML = `
      <div class="container animate-fade-in">
        <div style="margin:2rem 0 1.5rem;display:flex;align-items:center;gap:0.75rem;font-size:0.92rem;">
          <a href="#browse" class="btn btn-secondary btn-sm">${getIcon('arrowLeft')} Back to Directory</a>
          <span style="color:var(--text-muted);">/</span>
          <span style="font-weight:700;color:var(--dark);">${escapeHtml(item.title)}</span>
        </div>

        <div class="item-detail-grid">
          <!-- Left Column: Photo & Reporter -->
          <div>
            <div class="detail-media-card">
              <img src="${safeImageUrl}" alt="${escapeHtml(item.title)}" class="detail-main-img" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80'" />
              <div class="detail-badges-overlay">
                <span class="badge ${isLost ? 'badge-lost' : 'badge-found'}">${isLost ? 'LOST ITEM' : 'FOUND ITEM'}</span>
                <span class="badge badge-${item.status}">${item.status.toUpperCase()}</span>
              </div>
            </div>

            <!-- Reporter Details -->
            <div class="card detail-reporter-card">
              <div style="font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--text-muted);letter-spacing:0.05em;margin-bottom:0.85rem;">
                Reported By
              </div>
              <div style="display:flex;align-items:center;gap:0.85rem;">
                <div class="reporter-avatar-circle">${getIcon('user')}</div>
                <div>
                  <div style="font-weight:800;font-size:1.1rem;color:var(--dark);">${escapeHtml(item.contactName || 'KNUST Member')}</div>
                  <div style="font-size:0.82rem;color:var(--text-muted);">Campus Community</div>
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:0.45rem;font-size:0.86rem;color:var(--text-muted);margin-top:1rem;padding-top:0.85rem;border-top:1px solid var(--border);">
                ${item.contactPhone ? `<div style="display:flex;align-items:center;gap:0.5rem;">${getIcon('phone')} <span>${escapeHtml(item.contactPhone)}</span></div>` : ''}
                <div style="display:flex;align-items:center;gap:0.5rem;">${getIcon('calendar')} <span>Reported: ${formatDate(item.createdAt || item.date)}</span></div>
              </div>
            </div>

            <!-- Handover Safety Rules -->
            <div class="detail-safety-card">
              <div style="display:flex;align-items:center;gap:0.45rem;font-weight:800;font-size:0.92rem;margin-bottom:0.45rem;">
                ${getIcon('shield')} Official KNUST Handover Safety
              </div>
              <p style="font-size:0.84rem;line-height:1.55;margin:0;">
                Always meet in broad daylight at the <strong>KNUST Security Directorate</strong> or <strong>Prempeh II Library Desk</strong>. Never conduct unverified or off-campus handovers.
              </p>
            </div>
          </div>

          <!-- Right Column: Specs, Description, Action & Smart Matches -->
          <div>
            <div class="card detail-content-card">
              <div style="font-size:0.8rem;font-weight:800;color:var(--gold);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:0.4rem;">
                ${escapeHtml(item.category || 'General Item')}
              </div>
              <h1 style="font-size:2.2rem;font-weight:800;color:var(--dark);line-height:1.2;margin-bottom:1rem;">
                ${escapeHtml(item.title)}
              </h1>

              <div class="detail-specs-bar">
                <div class="spec-pill">
                  <span class="spec-pill-label">Location:</span>
                  <span class="spec-pill-val">${getIcon('mapPin')} ${escapeHtml(item.location || 'KNUST')}</span>
                </div>
                <div class="spec-pill">
                  <span class="spec-pill-label">Date:</span>
                  <span class="spec-pill-val">${getIcon('calendar')} ${formatDate(item.date)}</span>
                </div>
              </div>

              <div style="margin:1.75rem 0;">
                <h3 style="font-size:1rem;font-weight:800;color:var(--dark);margin-bottom:0.5rem;">Physical Description</h3>
                <div class="detail-desc-box">${escapeHtml(item.description || 'No additional details logged.')}</div>
              </div>

              <!-- Main CTA Action -->
              <div>
                ${item.status === 'open' && !isOwner ? `
                  <button class="btn btn-primary btn-lg" id="claim-item-btn" style="width:100%;font-size:1.1rem;padding:1rem;">
                    ${getIcon('lock')} Claim This ${isLost ? 'Found Item' : 'Belonging'}
                  </button>
                ` : ''}

                ${isOwner && item.status === 'open' ? `
                  <button class="btn btn-primary btn-lg" id="resolve-item-btn" style="width:100%;font-size:1.1rem;padding:1rem;">
                    ${getIcon('check')} Mark as Returned / Resolved
                  </button>
                ` : ''}

                ${item.status !== 'open' ? `
                  <div style="padding:1.15rem;background:rgba(209,250,229,0.85);border-radius:var(--radius-md);color:#065f46;font-weight:700;display:flex;align-items:center;gap:0.5rem;border:1px solid #a7f3d0;">
                    ${getIcon('check')} This item has been successfully resolved (${item.status.toUpperCase()}).
                  </div>
                ` : ''}
              </div>
            </div>

            <!-- AI Smart Match Card -->
            <div class="card detail-smart-card">
              <div style="display:flex;align-items:center;gap:0.55rem;margin-bottom:0.35rem;">
                <span style="color:var(--gold);">${getIcon('sparkles')}</span>
                <h3 style="font-size:1.15rem;font-weight:800;color:var(--dark);margin:0;">AI Smart Match Recommendations</h3>
              </div>
              <p style="color:var(--text-muted);font-size:0.86rem;margin-bottom:1.15rem;">
                Automatic cross-matching with other active campus reports:
              </p>

              ${smartMatches.length === 0 ? `
                <div style="font-size:0.88rem;color:var(--text-muted);padding:1rem;background:rgba(248,250,252,0.7);border-radius:var(--radius-md);border:1px solid var(--border);">
                  No reciprocal match recorded yet. We will automatically alert you when a corresponding item is logged.
                </div>
              ` : `
                <div style="display:flex;flex-direction:column;gap:0.75rem;">
                  ${smartMatches.map(m => `
                    <div class="card" onclick="window.location.hash='#item/${m.item.id}'" style="display:flex;align-items:center;gap:1rem;padding:0.85rem;cursor:pointer;transition:transform 0.2s ease;">
                      <img src="${m.item.imageUrl}" class="smart-thumb" alt="${escapeHtml(m.item.title)}" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80'" style="width:54px;height:54px;border-radius:var(--radius-sm);object-fit:cover;" />
                      <div style="flex:1;">
                        <div style="font-weight:700;font-size:0.92rem;color:var(--dark);">${escapeHtml(m.item.title)}</div>
                        <div style="font-size:0.78rem;color:var(--text-muted);display:flex;align-items:center;gap:0.35rem;margin-top:0.25rem;">
                          ${getIcon('mapPin')} ${escapeHtml(m.item.location)} • ${formatDate(m.item.date)}
                        </div>
                      </div>
                      <div class="badge ${m.score >= 80 ? 'badge-open' : 'badge-claimed'}" style="font-weight:800;font-size:0.82rem;padding:0.4rem 0.85rem;">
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

    const claimBtn = document.getElementById('claim-item-btn');
    if (claimBtn) claimBtn.addEventListener('click', () => openClaimModal(item));

    const resolveBtn = document.getElementById('resolve-item-btn');
    if (resolveBtn) {
      resolveBtn.addEventListener('click', () => {
        item.status = 'returned';
        saveStore(store);
        showToast('Item marked as Returned!', 'success');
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
        <div class="modal-dialog card animate-scale-up" onclick="event.stopPropagation()">
          <div class="modal-header">
            <div>
              <div class="badge badge-claimed" style="margin-bottom:0.35rem;">${getIcon('shield')} Ownership Verification</div>
              <h2 style="font-size:1.35rem;font-weight:800;color:var(--dark);margin:0;">Claim: ${escapeHtml(item.title)}</h2>
            </div>
            <button class="modal-close-btn" id="modal-close-btn">${getIcon('x')}</button>
          </div>

          <div class="modal-body">
            <div class="claim-notice">
              <strong>Anti-Fraud Notice:</strong> Please provide confidential proof of ownership that wasn't revealed in the public description (e.g. lock screen wallpaper, specific scratches, unique serial number).
            </div>

            <form id="claim-form">
              <div class="form-group">
                <label class="form-label">Confidential Proof Description <span class="text-danger">*</span> (Min 20 characters)</label>
                <textarea id="claim-proof-text" class="form-control" rows="3" placeholder="Describe distinct identifying characteristics (e.g. 'Has a cracked volume button and a sticker of Liverpool FC on the back cover')..."></textarea>
                <div class="char-counter" id="claim-char-count">0 / 20 characters minimum</div>
              </div>

              <div class="form-group">
                <label class="form-label">Serial Number or Engraved Initials (Optional)</label>
                <input type="text" id="claim-serial-input" class="form-control" placeholder="e.g. SN: 93849102 or 'KM' carved on bottom" />
              </div>

              <div class="form-group">
                <label class="form-label">Preferred Official Handover Location</label>
                <select id="claim-location-select" class="form-control">
                  <option value="KNUST Security Directorate Main Office">KNUST Security Directorate Main Office</option>
                  <option value="Prempeh II Library Security Desk">Prempeh II Library Security Desk</option>
                  <option value="Unity Hall Porter's Lodge">Unity Hall Porter's Lodge</option>
                  <option value="Africa Hall Porter's Lodge">Africa Hall Porter's Lodge</option>
                  <option value="SRC Union Secretariat">SRC Union Secretariat</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Your Phone Number</label>
                <input type="text" id="claim-phone-input" class="form-control" value="${escapeHtml(user.phone || '+233 24 123 4567')}" />
              </div>

              <div style="display:flex;justify-content:flex-end;gap:0.75rem;margin-top:1.5rem;">
                <button type="button" class="btn btn-secondary" id="claim-cancel-btn">Cancel</button>
                <button type="submit" class="btn btn-primary" id="claim-submit-btn" disabled>Submit Verification</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    const close = () => { container.innerHTML = ''; };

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
      <div class="container animate-fade-in" style="max-width:820px;margin-top:2.5rem;margin-bottom:3.5rem;">
        <div class="card" style="padding:2.5rem;">
          <div style="text-align:center;margin-bottom:2rem;">
            <h1 style="font-size:2.2rem;font-weight:800;color:var(--dark);margin-bottom:0.5rem;">Report an Item</h1>
            <p style="color:var(--text-muted);font-size:1.05rem;">Help reunite lost property by providing accurate details and photos.</p>
          </div>

          <div class="post-type-toggle" style="margin-bottom:2rem;">
            <button class="post-toggle-btn active lost" id="post-type-lost" data-type="lost">
              🔴 I Lost an Item
            </button>
            <button class="post-toggle-btn" id="post-type-found" data-type="found">
              🟢 I Found an Item
            </button>
          </div>

          <form id="post-item-form">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.25rem;">
              <div class="form-group">
                <label class="form-label">Item Name / Title <span class="text-danger">*</span></label>
                <input type="text" id="post-title" class="form-control" placeholder="e.g. Casio fx-991EX Calculator, Student ID Card..." required />
              </div>

              <div class="form-group">
                <label class="form-label">Category <span class="text-danger">*</span></label>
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

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.25rem;">
              <div class="form-group">
                <label class="form-label">Campus Location <span class="text-danger">*</span></label>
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

              <div class="form-group">
                <label class="form-label">Date Lost / Found <span class="text-danger">*</span></label>
                <input type="date" id="post-date" class="form-control" value="${new Date().toISOString().split('T')[0]}" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Detailed Physical Description & Distinct Markings <span class="text-danger">*</span></label>
              <textarea id="post-desc" class="form-control" rows="4" placeholder="Mention color, brand, condition, room number, or distinct features..." required></textarea>
            </div>

            <div class="form-group">
              <label class="form-label">Attach Item Photo (Auto-compressed client-side)</label>
              <div class="drop-zone" id="post-drop-zone">
                <input type="file" id="post-file-input" accept="image/*" class="file-hidden" />
                <div id="drop-zone-prompt">
                  <div class="drop-icon">${getIcon('upload')}</div>
                  <div style="font-weight:700;color:var(--dark);margin-bottom:0.25rem;">Click to upload or drag & drop photo</div>
                  <div style="font-size:0.8rem;color:var(--text-muted);">Automatically optimized under 150KB via HTML5 Canvas</div>
                </div>
                <div class="image-preview-container hide" id="image-preview-container">
                  <img id="image-preview-el" class="image-preview" src="" alt="Preview" />
                  <div style="display:flex;align-items:center;gap:0.75rem;margin-top:0.5rem;">
                    <span id="preview-size-badge" class="badge badge-open">Optimized</span>
                    <button type="button" class="btn btn-sm btn-danger" id="remove-image-btn">${getIcon('x')} Remove</button>
                  </div>
                </div>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.25rem;">
              <div class="form-group">
                <label class="form-label">Contact Person</label>
                <input type="text" id="post-contact-name" class="form-control" value="${escapeHtml(user.name)}" required />
              </div>

              <div class="form-group">
                <label class="form-label">Phone Number</label>
                <input type="text" id="post-contact-phone" class="form-control" value="${escapeHtml(user.phone || '+233 24 123 4567')}" required />
              </div>
            </div>

            <button type="submit" class="btn btn-primary btn-lg" style="width:100%;margin-top:1rem;">
              Publish Campus Report
            </button>
          </form>
        </div>
      </div>
    `;

    let itemType = 'lost';
    const lostBtn = document.getElementById('post-type-lost');
    const foundBtn = document.getElementById('post-type-found');

    lostBtn.addEventListener('click', () => {
      lostBtn.className = 'post-toggle-btn active lost';
      foundBtn.className = 'post-toggle-btn';
      itemType = 'lost';
    });

    foundBtn.addEventListener('click', () => {
      foundBtn.className = 'post-toggle-btn active found';
      lostBtn.className = 'post-toggle-btn';
      itemType = 'found';
    });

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

        const kb = Math.round((dataUrl.length * 3) / 4 / 1024);
        sizeBadge.textContent = `Optimized: ${kb} KB`;
        showToast(`Image compressed to ${kb} KB!`, 'success');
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
    
    const smartAlerts = [];
    myItems.filter(i => i.type === 'lost').forEach(lostItem => {
      const matches = findSmartMatches(lostItem, store.items || []);
      matches.forEach(m => {
        smartAlerts.push({ lostItem, foundItem: m.item, score: m.score });
      });
    });

    main.innerHTML = `
      <div class="container animate-fade-in" style="margin-top:2.5rem;margin-bottom:3.5rem;">
        <div class="card profile-card">
          <img src="${user.avatar}" class="profile-avatar" alt="${escapeHtml(user.name)}" />
          <div class="profile-info">
            <h1 class="profile-name">${escapeHtml(user.name)}</h1>
            <div class="profile-sub">${escapeHtml(user.department || 'KNUST')} • <span style="color:var(--gold);font-weight:700;">${escapeHtml(user.hall || 'Campus')}</span></div>
            <div class="profile-meta">
              <span>${getIcon('mail')} ${escapeHtml(user.email)}</span>
              <span>${getIcon('phone')} ${escapeHtml(user.phone || '+233 24 000 0000')}</span>
            </div>
          </div>
          <div>
            <span class="badge ${user.role === 'admin' ? 'badge-claimed' : 'badge-open'}">${user.role.toUpperCase()}</span>
          </div>
        </div>

        <div class="card" style="padding:0.4rem;display:flex;gap:0.5rem;margin-bottom:2rem;">
          <button class="activity-tab active" data-tab="tab-items">My Reported Items (${myItems.length})</button>
          <button class="activity-tab" data-tab="tab-claims">My Claims (${myClaims.length})</button>
          <button class="activity-tab" data-tab="tab-alerts">Smart Matches (${smartAlerts.length})</button>
        </div>

        <div id="tab-items">
          ${myItems.length === 0 ? `
            <div class="card empty-state" style="padding:3rem;text-align:center;">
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

        <div class="hide" id="tab-claims">
          ${myClaims.length === 0 ? `
            <div class="card empty-state" style="padding:3rem;text-align:center;">
              <h3>No claims submitted</h3>
              <p>Browse found items and submit ownership verification proof to claim them.</p>
              <a href="#browse" class="btn btn-secondary mt-3">Browse Directory</a>
            </div>
          ` : `
            <div class="claims-list">
              ${myClaims.map(claim => {
                const item = (store.items || []).find(i => i.id === claim.itemId);
                return `
                  <div class="card claim-record-card">
                    <div class="claim-record-header">
                      <div>
                        <h3 style="font-size:1.15rem;font-weight:800;color:var(--dark);">Claim for: ${escapeHtml(item ? item.title : 'Item #' + claim.itemId)}</h3>
                        <div class="claim-date">Filed: ${formatDate(claim.createdAt)}</div>
                      </div>
                      <span class="badge badge-${claim.status || 'pending'}">${(claim.status || 'pending').toUpperCase()}</span>
                    </div>
                    <div style="font-size:0.9rem;display:flex;flex-direction:column;gap:0.4rem;">
                      <div><strong>Your Secret Proof:</strong> "${escapeHtml(claim.proofDetails)}"</div>
                      ${claim.serialNumber ? `<div><strong>Serial / ID:</strong> <code>${escapeHtml(claim.serialNumber)}</code></div>` : ''}
                      <div><strong>Handover Spot:</strong> ${escapeHtml(claim.meetingLocation || 'Security Directorate')}</div>
                      ${claim.adminNotes ? `<div class="claim-admin-notes"><strong>Admin Feedback:</strong> ${escapeHtml(claim.adminNotes)}</div>` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>

        <div class="hide" id="tab-alerts">
          ${smartAlerts.length === 0 ? `
            <div class="card empty-state" style="padding:3rem;text-align:center;">
              <h3>No AI Smart Matches found yet</h3>
              <p>As soon as a matching found item is logged anywhere on campus, it will appear here.</p>
            </div>
          ` : `
            <div class="smart-alerts-list">
              ${smartAlerts.map(alert => `
                <div class="card smart-alert-card" style="padding:1.5rem;margin-bottom:1rem;">
                  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem;">
                    <span class="badge badge-claimed">${getIcon('sparkles')} ${alert.score}% Probability Match</span>
                    <a href="#item/${alert.foundItem.id}" class="btn btn-sm btn-primary">View Found Item</a>
                  </div>
                  <div class="smart-alert-comparison">
                    <div class="match-col">
                      <span style="font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--text-muted);">Your Lost Report:</span>
                      <h4 style="font-size:1.05rem;font-weight:800;color:var(--dark);">${escapeHtml(alert.lostItem.title)}</h4>
                      <p style="font-size:0.82rem;color:var(--text-muted);">${escapeHtml(alert.lostItem.location)} • ${formatDate(alert.lostItem.date)}</p>
                    </div>
                    <div style="font-size:1.5rem;color:var(--primary);">➔</div>
                    <div class="match-col">
                      <span style="font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--text-muted);">Corresponding Found Item:</span>
                      <h4 style="font-size:1.05rem;font-weight:800;color:var(--dark);">${escapeHtml(alert.foundItem.title)}</h4>
                      <p style="font-size:0.82rem;color:var(--text-muted);">${escapeHtml(alert.foundItem.location)} • ${formatDate(alert.foundItem.date)}</p>
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;

    document.querySelectorAll('.activity-tab').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        document.querySelectorAll('.activity-tab').forEach(b => b.classList.remove('active'));
        tabBtn.classList.add('active');

        const targetId = tabBtn.getAttribute('data-tab');
        document.getElementById('tab-items').classList.add('hide');
        document.getElementById('tab-claims').classList.add('hide');
        document.getElementById('tab-alerts').classList.add('hide');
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

    const isAdmin = user.role === 'admin';
    const items = store.items || [];
    const claims = store.claims || [];
    const pendingClaims = claims.filter(c => c.status === 'pending');
    const approvedClaims = claims.filter(c => c.status === 'approved');

    main.innerHTML = `
      <div class="container animate-fade-in" style="margin-top:2.5rem;margin-bottom:3.5rem;">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:2rem;">
          <div>
            <div class="badge badge-claimed" style="margin-bottom:0.4rem;">${getIcon('shield')} KNUST Security Directorate</div>
            <h1 style="font-size:2.2rem;font-weight:800;color:var(--dark);">Admin Management Console</h1>
          </div>
          <button class="btn btn-secondary btn-sm" id="reset-db-btn">
            ${getIcon('refresh')} Reset All Demo Data
          </button>
        </div>

        ${!isAdmin ? `
          <div class="card admin-warning-banner">
            <div>
              <h3 style="font-size:1.1rem;font-weight:800;color:#92400e;margin-bottom:0.25rem;">Currently in Student Mode (${escapeHtml(user.name)})</h3>
              <p style="font-size:0.88rem;color:#78350f;">You can browse the queue, or switch to the Security Admin persona to approve claims.</p>
            </div>
            <button class="btn btn-primary btn-sm" id="switch-admin-persona-btn">Switch to Security Admin</button>
          </div>
        ` : ''}

        <div class="stats-grid">
          <div class="card stat-card">
            <span class="stat-number stat-open">${items.length}</span>
            <div class="stat-label">Total Campus Listings</div>
          </div>
          <div class="card stat-card">
            <span class="stat-number stat-claimed">${pendingClaims.length}</span>
            <div class="stat-label">Pending Claim Reviews</div>
          </div>
          <div class="card stat-card">
            <span class="stat-number stat-returned">${approvedClaims.length}</span>
            <div class="stat-label">Verified & Handed Over</div>
          </div>
          <div class="card stat-card">
            <span class="stat-number" style="color:#0ea5e9;">98.4%</span>
            <div class="stat-label">Verification Accuracy</div>
          </div>
        </div>

        <!-- Claims Queue -->
        <div class="card" style="padding:2rem;margin-bottom:2.5rem;">
          <div style="margin-bottom:1.5rem;">
            <h2 style="font-size:1.5rem;font-weight:800;color:var(--dark);">Verification Queue (${pendingClaims.length} Pending)</h2>
            <p style="color:var(--text-muted);font-size:0.95rem;">Review claimant's confidential proof against item description before release.</p>
          </div>

          ${pendingClaims.length === 0 ? `
            <div style="text-align:center;padding:2.5rem;color:var(--text-muted);">
              <div style="font-size:2rem;color:var(--primary);margin-bottom:0.5rem;">${getIcon('check')}</div>
              <h3 style="font-size:1.2rem;font-weight:800;color:var(--dark);">Queue is clear!</h3>
              <p>All student property claims have been reviewed.</p>
            </div>
          ` : `
            <div class="claims-queue-list">
              ${pendingClaims.map(claim => {
                const item = items.find(i => i.id === claim.itemId);
                return `
                  <div class="card admin-claim-card highlight-pending" id="admin-claim-${claim.id}">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:0.75rem;margin-bottom:1rem;">
                      <div>
                        <h3 style="font-size:1.15rem;font-weight:800;color:var(--dark);">Claim for: ${escapeHtml(item ? item.title : 'Item #' + claim.itemId)}</h3>
                        <div style="font-size:0.85rem;color:var(--text-muted);">
                          Claimant: <strong>${escapeHtml(claim.claimantName)}</strong> • Phone: <strong>${escapeHtml(claim.claimantPhone)}</strong>
                        </div>
                      </div>
                      <span class="badge badge-claimed">PENDING REVIEW</span>
                    </div>

                    <div class="side-by-side-comparison">
                      <div class="comp-box">
                        <span style="font-size:0.72rem;font-weight:800;text-transform:uppercase;color:var(--text-muted);display:block;margin-bottom:0.35rem;">Public Item Description:</span>
                        <p style="font-size:0.88rem;color:var(--text-main);">${escapeHtml(item ? item.description : 'N/A')}</p>
                      </div>
                      <div class="comp-box proof-box">
                        <span style="font-size:0.72rem;font-weight:800;text-transform:uppercase;color:#b45309;display:block;margin-bottom:0.35rem;">Claimant's Secret Proof:</span>
                        <p style="font-size:0.88rem;font-weight:700;">"${escapeHtml(claim.proofDetails)}"</p>
                        ${claim.serialNumber ? `<div style="margin-top:0.35rem;font-size:0.8rem;">Serial/Initials: <code>${escapeHtml(claim.serialNumber)}</code></div>` : ''}
                      </div>
                    </div>

                    <div class="admin-claim-actions">
                      <div style="font-size:0.86rem;color:var(--text-muted);display:flex;align-items:center;gap:0.4rem;">
                        ${getIcon('mapPin')} Handover Spot: <strong>${escapeHtml(claim.meetingLocation || 'Security Desk')}</strong>
                      </div>
                      <div style="display:flex;gap:0.5rem;">
                        <button class="btn btn-sm btn-danger reject-claim-btn" data-claim-id="${claim.id}">Reject Claim</button>
                        <button class="btn btn-sm btn-primary approve-claim-btn" data-claim-id="${claim.id}">Approve & Release</button>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>

        <!-- Postings Table -->
        <div class="card" style="padding:2rem;">
          <h2 style="font-size:1.5rem;font-weight:800;color:var(--dark);margin-bottom:0.5rem;">Campus Directory Management</h2>
          <p style="color:var(--text-muted);font-size:0.95rem;margin-bottom:1.5rem;">Full administrative records across KNUST.</p>

          <div style="overflow-x:auto;">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Action</th>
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
                    <td><span class="badge badge-${item.status}">${item.status}</span></td>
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

    document.querySelectorAll('.approve-claim-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const claimId = btn.getAttribute('data-claim-id');
        const claim = store.claims.find(c => c.id === claimId);
        if (!claim) return;

        claim.status = 'approved';
        claim.adminNotes = 'Verified by KNUST Security Services. Ready for in-person pickup with student ID.';

        const item = store.items.find(i => i.id === claim.itemId);
        if (item) item.status = 'claimed';

        saveStore(store);
        showToast(`Claim approved! Item marked as Claimed.`, 'success');
        renderAdmin();
      });
    });

    document.querySelectorAll('.reject-claim-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const claimId = btn.getAttribute('data-claim-id');
        const reason = prompt('Enter rejection reason for student:', 'Confidential markings provided did not match physical item.');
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
