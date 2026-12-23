export const CATEGORIES = ['Food', 'Travel', 'Bills', 'Other'];
export const TYPES = ['Income', 'Expense'];
export const MAX_AMOUNT = 1_000_000_000;
export const MAX_TITLE = 100;
const FIELDS = ['title', 'amount', 'category', 'date', 'type'];

/** True only for a real calendar date written as YYYY-MM-DD, years 2000-2100. */
export function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 2000 || year > 2100) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

const checks = {
  title(value) {
    if (typeof value !== 'string' || !value.trim()) return { error: 'Title is required' };
    const title = value.trim();
    if (title.length > MAX_TITLE) return { error: `Title must be ${MAX_TITLE} characters or fewer` };
    // Control characters are never part of a real title (and Postgres rejects NUL).
    if (/\p{Cc}/u.test(title)) return { error: 'Title contains characters that are not allowed' };
    return { value: title };
  },
  amount(value) {
    if (value === '' || value === null || value === undefined) return { error: 'Amount is required' };
    const isNumberText = typeof value === 'string' && /^\d+(\.\d+)?$/.test(value.trim());
    if (typeof value !== 'number' && !isNumberText) return { error: 'Amount must be a number' };
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount <= 0) return { error: 'Amount must be greater than 0' };
    if (amount > MAX_AMOUNT) return { error: 'Amount is too large' };
    if (Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-4) {
      return { error: 'Amount can have at most 2 decimal places' };
    }
    return { value: Math.round(amount * 100) / 100 };
  },
  category(value) {
    return CATEGORIES.includes(value)
      ? { value }
      : { error: `Category must be one of: ${CATEGORIES.join(', ')}` };
  },
  date(value) {
    return isValidDate(value) ? { value } : { error: 'Date must be a valid date (YYYY-MM-DD)' };
  },
  type(value) {
    return TYPES.includes(value) ? { value } : { error: `Type must be one of: ${TYPES.join(', ')}` };
  },
};

/**
 * Validates a request body.
 * partial = false (POST, PUT): every field is required.
 * partial = true (PATCH): only the fields sent are checked, at least one is needed.
 */
export function validateExpense(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: { body: 'Send a JSON object' } };
  }
  const data = {};
  const errors = {};
  for (const field of FIELDS) {
    if (partial && !(field in body)) continue;
    const result = checks[field](body[field]);
    if (result.error) errors[field] = result.error;
    else data[field] = result.value;
  }
  if (partial && !Object.keys(data).length && !Object.keys(errors).length) {
    errors.body = `Send at least one of: ${FIELDS.join(', ')}`;
  }
  return Object.keys(errors).length ? { errors } : { data };
}

/** Validates the optional filters of GET /api/expenses. */
export function validateFilters(query) {
  const filters = {};
  const errors = {};
  for (const [key, value] of Object.entries(query)) {
    if (!['category', 'type', 'search', 'from', 'to'].includes(key) || value === '') continue;
    if (typeof value !== 'string') errors[key] = `${key} must be given once`;
    else if (key === 'category' && !CATEGORIES.includes(value)) errors[key] = checks.category(value).error;
    else if (key === 'type' && !TYPES.includes(value)) errors[key] = checks.type(value).error;
    else if ((key === 'from' || key === 'to') && !isValidDate(value)) errors[key] = `${key} must be YYYY-MM-DD`;
    else if (key === 'search' && (value.length > MAX_TITLE || /\p{Cc}/u.test(value))) errors[key] = 'search is not valid';
    else filters[key] = value;
  }
  if (filters.from && filters.to && filters.from > filters.to) errors.from = 'from must not be after to';
  return Object.keys(errors).length ? { errors } : { filters };
}

export function validateBudget(category, body) {
  const errors = {};
  const name = checks.category(category);
  const amount = checks.amount(body?.amount);
  if (name.error) errors.category = name.error;
  if (amount.error) errors.amount = amount.error;
  return Object.keys(errors).length ? { errors } : { data: { category: name.value, amount: amount.value } };
}

const username = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '');

export const validatePassword = (value) =>
  typeof value === 'string' && value.length >= 8 && value.length <= 72 ? '' : 'Password must be 8 to 72 characters';

export function validateCredentials(body) {
  const errors = {};
  const name = username(body?.username);
  const password = body?.password;
  if (!/^[a-z0-9_.-]{3,30}$/.test(name)) {
    errors.username = 'Username must be 3 to 30 letters, numbers, dots, dashes or underscores';
  }
  const problem = validatePassword(password);
  if (problem) errors.password = problem;
  return Object.keys(errors).length ? { errors } : { data: { username: name, password } };
}

export function validateLogin(body) {
  const name = username(body?.username);
  const password = body?.password;
  if (!name || typeof password !== 'string' || !password || password.length > 72 || name.length > 30) {
    return { errors: { username: 'Enter your username and password' } };
  }
  return { data: { username: name, password } };
}

/** The same day in the following month, or that month's last day if it is shorter. */
export function nextMonth(date, day) {
  const [year, month] = date.split('-').map(Number);
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, last))).toISOString().slice(0, 10);
}
