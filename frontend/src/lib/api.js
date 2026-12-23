// The frontend talks only to our backend API. It never connects to the database.
const BASE = (import.meta.env?.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '');
const STORE = 'khaata-session';

export class ApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

/** The logged-in user and token, or null for the shared demo ledger. */
export const session = {
  read() {
    try {
      return JSON.parse(localStorage.getItem(STORE));
    } catch {
      return null;
    }
  },
  save(value) {
    try {
      if (value) localStorage.setItem(STORE, JSON.stringify(value));
      else localStorage.removeItem(STORE);
    } catch {
      /* storage can be blocked: the login then lasts until the page closes */
    }
    token = value?.token || null;
  },
};
let token = session.read()?.token || null;
let onExpired = () => {};
export const whenSessionExpires = (handler) => {
  onExpired = handler;
};

async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token && path !== '/auth/login' && path !== '/auth/register') headers.Authorization = `Bearer ${token}`;
  let response;
  try {
    response = await fetch(`${BASE}/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    if (response.status === 401 && headers.Authorization) onExpired();
    throw new ApiError(data?.message || 'The server sent an unexpected reply.', response.status, data?.errors);
  }
  return data;
}

export const api = {
  list: () => request('/expenses'),
  create: (expense) => request('/expenses', { method: 'POST', body: expense }),
  update: (id, expense) => request(`/expenses/${id}`, { method: 'PUT', body: expense }),
  remove: (id) => request(`/expenses/${id}`, { method: 'DELETE' }),

  logIn: (body) => request('/auth/login', { method: 'POST', body }),
  register: (body) => request('/auth/register', { method: 'POST', body }),

  me: () => request('/auth/me'),
  changePassword: (body) => request('/auth/password', { method: 'PUT', body }),

  accounts: () => request('/admin/users'),
  setRole: (id, role) => request(`/admin/users/${id}`, { method: 'PATCH', body: { role } }),
  removeAccount: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),

  budgets: () => request('/budgets'),
  setBudget: (category, amount) => request(`/budgets/${category}`, { method: 'PUT', body: { amount } }),
  removeBudget: (category) => request(`/budgets/${category}`, { method: 'DELETE' }),

  reminders: () => request('/recurring'),
  addReminder: (body) => request('/recurring', { method: 'POST', body }),
  recordReminder: (id) => request(`/recurring/${id}/record`, { method: 'POST' }),
  skipReminder: (id) => request(`/recurring/${id}/skip`, { method: 'POST' }),
  removeReminder: (id) => request(`/recurring/${id}`, { method: 'DELETE' }),
};
