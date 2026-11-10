import { INITIAL_DATA } from './seedData';

const API_BASE = '/api';
const LOCAL_STORAGE_KEY = 'knust_findit_offline_db';

// Initialize offline storage with clone of initial data
function getLocalDb() {
  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.warn('Could not read local DB, using initial seeds', e);
  }
  const initial = JSON.parse(JSON.stringify(INITIAL_DATA));
  saveLocalDb(initial);
  return initial;
}

function saveLocalDb(db) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(db));
  } catch (e) {
    console.warn('Could not persist local DB to localStorage', e);
  }
}

// Fallback in-memory handler if the backend server is offline
function handleOfflineRequest(endpoint, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const db = getLocalDb();
  const [path, queryString] = endpoint.split('?');
  const params = new URLSearchParams(queryString || '');
  const segments = path.split('/').filter(Boolean);
  const resource = segments[0];
  const id = segments[1];

  console.log(`[Offline Fallback Active] ${method} ${endpoint}`);

  if (method === 'GET') {
    if (!resource || !db[resource]) {
      return [];
    }

    if (id) {
      const found = db[resource].find((x) => String(x.id) === String(id));
      if (!found) throw new Error(`${resource} #${id} not found`);
      const copy = { ...found };
      if (params.get('_expand') && resource === 'claims') {
        copy.item = db.items.find((i) => i.id === copy.itemId) || null;
      }
      return copy;
    }

    let list = [...(db[resource] || [])];

    // Search ?q=...
    const q = params.get('q');
    if (q) {
      const qLower = q.toLowerCase();
      list = list.filter((item) => JSON.stringify(item).toLowerCase().includes(qLower));
    }

    // Specific filters
    for (const [key, val] of params.entries()) {
      if (['_sort', '_order', '_page', '_limit', '_expand', 'q'].includes(key)) continue;
      list = list.filter((item) => {
        if (item[key] === undefined) return false;
        return String(item[key]).toLowerCase() === String(val).toLowerCase();
      });
    }

    // Expand
    if (params.get('_expand') && resource === 'claims') {
      list = list.map((c) => ({
        ...c,
        item: db.items.find((i) => i.id === c.itemId) || null,
        claimant: db.users.find((u) => u.id === c.claimantId) || null
      }));
    }

    return list;
  }

  if (method === 'POST') {
    if (resource === 'reset') {
      saveLocalDb(INITIAL_DATA);
      return { message: 'Reset success' };
    }

    const body = options.body ? JSON.parse(options.body) : {};
    const newId = body.id || `${resource.slice(0, 3)}-${Date.now()}`;
    const newItem = {
      ...body,
      id: newId,
      createdAt: body.createdAt || new Date().toISOString()
    };
    db[resource] = db[resource] || [];
    db[resource].unshift(newItem);
    saveLocalDb(db);
    return newItem;
  }

  if (method === 'PATCH' || method === 'PUT') {
    const body = options.body ? JSON.parse(options.body) : {};
    const list = db[resource] || [];
    const idx = list.findIndex((x) => String(x.id) === String(id));
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...body };
      saveLocalDb(db);
      return list[idx];
    }
    throw new Error('Not found');
  }

  if (method === 'DELETE') {
    const list = db[resource] || [];
    const idx = list.findIndex((x) => String(x.id) === String(id));
    if (idx !== -1) {
      const deleted = list.splice(idx, 1)[0];
      saveLocalDb(db);
      return deleted;
    }
    throw new Error('Not found');
  }

  return {};
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  try {
    // Attempt standard fetch with a 2-second timeout to avoid long hangs
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);

    const res = await fetch(url, { ...options, headers, signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) {
      // If server returned 404 or 500, fallback to local storage
      return handleOfflineRequest(endpoint, options);
    }
    return await res.json();
  } catch (error) {
    // Graceful offline fallback: if backend is not started or connection refused
    return handleOfflineRequest(endpoint, options);
  }
}

export const api = {
  // Items
  async getItems(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && val !== 'all') {
        params.append(key, val);
      }
    });
    const queryString = params.toString() ? `?${params.toString()}` : '';
    return request(`/items${queryString}`);
  },

  async getItemById(id, expand = true) {
    const qs = expand ? '?_expand=true' : '';
    return request(`/items/${id}${qs}`);
  },

  async createItem(item) {
    return request('/items', {
      method: 'POST',
      body: JSON.stringify(item)
    });
  },

  async updateItem(id, updates) {
    return request(`/items/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
  },

  async deleteItem(id) {
    return request(`/items/${id}`, {
      method: 'DELETE'
    });
  },

  // Users & Auth
  async getUsers() {
    return request('/users');
  },

  async getUserById(id) {
    return request(`/users/${id}`);
  },

  async login(email, password) {
    const users = await request(`/users?email=${encodeURIComponent(email.trim().toLowerCase())}`);
    const user = users && users[0];
    if (!user) {
      throw new Error('No account found with this email.');
    }
    if (user.password !== password) {
      throw new Error('Invalid password. Please try again.');
    }
    return user;
  },

  async signup(userData) {
    const existing = await request(`/users?email=${encodeURIComponent(userData.email.trim().toLowerCase())}`);
    if (existing && existing.length > 0) {
      throw new Error('An account with this email already exists.');
    }
    return request('/users', {
      method: 'POST',
      body: JSON.stringify({
        ...userData,
        email: userData.email.trim().toLowerCase(),
        role: userData.role || 'student',
        createdAt: new Date().toISOString()
      })
    });
  },

  // Claims
  async getClaims(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        params.append(key, val);
      }
    });
    params.append('_expand', 'true');
    return request(`/claims?${params.toString()}`);
  },

  async createClaim(claimData) {
    return request('/claims', {
      method: 'POST',
      body: JSON.stringify({
        ...claimData,
        status: 'pending',
        createdAt: new Date().toISOString()
      })
    });
  },

  async updateClaim(id, updates) {
    return request(`/claims/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
  },

  // Notifications
  async getNotifications(userId) {
    return request(`/notifications?userId=${encodeURIComponent(userId)}&_sort=createdAt&_order=desc`);
  },

  async markNotificationRead(id) {
    return request(`/notifications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ read: true })
    });
  },

  async createNotification(notifData) {
    return request('/notifications', {
      method: 'POST',
      body: JSON.stringify({
        ...notifData,
        read: false,
        createdAt: new Date().toISOString()
      })
    });
  },

  // Reset API Database
  async resetData() {
    return request('/reset', {
      method: 'POST'
    });
  }
};
