// The frontend talks only to our backend API. It never connects to the database.
const BASE = (import.meta.env?.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`${BASE}/api/expenses${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new ApiError(data?.message || 'The server sent an unexpected reply.', response.status, data?.errors);
  }
  return data;
}

export const api = {
  list: () => request(''),
  create: (expense) => request('', { method: 'POST', body: expense }),
  update: (id, expense) => request(`/${id}`, { method: 'PUT', body: expense }),
  remove: (id) => request(`/${id}`, { method: 'DELETE' }),
};
