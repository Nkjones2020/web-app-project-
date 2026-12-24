const API = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/$/, '');
const TOKEN_KEY = 'findit_token';

/** Fired when the server says the login is no longer valid. */
export const SESSION_ENDED = 'findit:session-ended';

export const token = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (value) => localStorage.setItem(TOKEN_KEY, value),
  clear: () => localStorage.removeItem(TOKEN_KEY)
};

async function request(path, { method = 'GET', body } = {}) {
  const sent = token.get();
  let res;
  try {
    res = await fetch(API + path, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(sent && { Authorization: `Bearer ${sent}` })
      },
      body: body && JSON.stringify(body)
    });
  } catch {
    throw new Error('Could not reach the FindIt server. Check your connection and try again.');
  }
  if (res.status === 204) return null;

  const json = await res.json().catch(() => null);
  if (res.ok && json) return json;

  const error = json?.error;
  // Ignore a late reply for an old token if someone has logged in again since.
  if (error?.code === 'INVALID_TOKEN' && token.get() === sent) {
    token.clear();
    window.dispatchEvent(new Event(SESSION_ENDED));
  }
  const details = error?.details?.map((d) => (d.field ? `${d.field}: ${d.message}` : d.message)).join('. ');
  throw Object.assign(new Error(details || error?.message || 'The FindIt server is not responding. Please try again.'), {
    status: res.status,
    code: error?.code
  });
}

const query = (filters) => {
  const params = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== 'all')
  ).toString();
  return params ? `?${params}` : '';
};
const id = encodeURIComponent;
const data = async (promise) => (await promise).data;
const post = (path, body) => request(path, { method: 'POST', body });
const patch = (path, body) => request(path, { method: 'PATCH', body });

// Lists return { data: [...], meta: { page, limit, total } }. Everything else returns the thing itself.
export const api = {
  // Accounts
  login: (email, password) => data(post('/auth/login', { email, password })),
  signup: (user) => data(post('/auth/signup', user)),
  logout: () => post('/auth/logout'),
  getMe: () => data(request('/auth/me')),
  verifyEmail: (code) => data(post('/auth/verify-email', { code })),
  resendCode: () => data(post('/auth/resend-code')),
  forgotPassword: (email) => data(post('/auth/forgot-password', { email })),

  getOptions: () => data(request('/options')),

  // Items
  getItems: (filters = {}) => request(`/items${query(filters)}`),
  getItemById: (itemId) => data(request(`/items/${id(itemId)}`)),
  getMatches: (itemId) => data(request(`/items/${id(itemId)}/matches`)),
  createItem: (item) => post('/items', item), // { data: item, matches: [...] }
  deleteItem: (itemId) => request(`/items/${id(itemId)}`, { method: 'DELETE' }),

  // Claims
  getClaims: (filters = {}) => request(`/claims${query(filters)}`),
  createClaim: (itemId, proofText) => data(post('/claims', { itemId, proofText })),

  // Notifications (meta also has the unread count)
  getNotifications: () => request('/notifications'),
  markNotificationRead: (notificationId) => data(post(`/notifications/${id(notificationId)}/read`)),
  markAllNotificationsRead: () => post('/notifications/read-all'),

  // Admin
  getStats: () => data(request('/admin/stats')),
  approveClaim: (claimId, notes) => data(post(`/admin/claims/${id(claimId)}/approve`, notes ? { notes } : {})),
  rejectClaim: (claimId, notes) => data(post(`/admin/claims/${id(claimId)}/reject`, notes ? { notes } : {})),
  setItemStatus: (itemId, status) => data(patch(`/admin/items/${id(itemId)}/status`, { status })),
  getUsers: (filters = {}) => request(`/admin/users${query(filters)}`),
  setUserRole: (userId, role) => data(patch(`/admin/users/${id(userId)}/role`, { role }))
};
