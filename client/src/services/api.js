const API_BASE = '/api';

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  try {
    const res = await fetch(url, { ...options, headers });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error || `Request failed with status ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.error(`API Error on [${options.method || 'GET'} ${url}]:`, error);
    throw error;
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
    // Check if user already exists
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
    // Auto-expand related items and claimants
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

  // Reset API Database (for demoing)
  async resetData() {
    return request('/reset', {
      method: 'POST'
    });
  }
};

