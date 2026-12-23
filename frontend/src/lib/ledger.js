// Pure helpers: validation, money and date formatting, totals, filtering, CSV.
export const CATEGORIES = ['Food', 'Travel', 'Bills', 'Other'];
export const TYPES = ['Income', 'Expense'];

export function todayISO(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return y >= 2000 && y <= 2100 && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** Same rules as the server, so mistakes are shown before anything is sent. */
export function validate(form) {
  const errors = {};
  const title = form.title.trim();
  const amount = String(form.amount).trim();
  if (!title) errors.title = 'Enter a title';
  else if (title.length > 100) errors.title = 'Keep the title to 100 characters or fewer';
  if (!amount) errors.amount = 'Enter an amount';
  else if (!/^\d+(\.\d{1,2})?$/.test(amount)) errors.amount = 'Use a number with up to 2 decimal places';
  else if (Number(amount) <= 0) errors.amount = 'Amount must be more than 0';
  else if (Number(amount) > 1_000_000_000) errors.amount = 'Amount is too large';
  if (!CATEGORIES.includes(form.category)) errors.category = 'Choose a category';
  if (!isRealDate(form.date)) errors.date = 'Choose a valid date';
  if (!TYPES.includes(form.type)) errors.type = 'Choose income or expense';
  return errors;
}

export function money(value) {
  const digits = Number.isInteger(value) ? 0 : 2;
  const text = Math.abs(value).toLocaleString('en-PK', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return `${value < 0 ? '−' : ''}Rs ${text}`;
}

const utcDate = (iso) => new Date(`${iso}T00:00:00Z`);
export const shortDate = (iso) =>
  utcDate(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const monthName = (month, style = 'long') =>
  utcDate(`${month}-01`).toLocaleDateString('en-GB', {
    month: style,
    year: style === 'long' ? 'numeric' : undefined,
    timeZone: 'UTC',
  });

/** Totals are added in paisa (whole numbers) so decimals never drift. */
export function totals(expenses) {
  let income = 0;
  let expense = 0;
  for (const item of expenses) {
    if (item.type === 'Income') income += Math.round(item.amount * 100);
    else expense += Math.round(item.amount * 100);
  }
  return { income: income / 100, expense: expense / 100, balance: (income - expense) / 100 };
}

export const inMonth = (expenses, month) =>
  month ? expenses.filter((item) => item.date.startsWith(month)) : expenses;

export const monthsIn = (expenses) =>
  [...new Set(expenses.map((item) => item.date.slice(0, 7)))].sort().reverse();

const SORTS = {
  newest: (a, b) => b.date.localeCompare(a.date) || b.id - a.id,
  oldest: (a, b) => a.date.localeCompare(b.date) || a.id - b.id,
  highest: (a, b) => b.amount - a.amount || b.id - a.id,
  lowest: (a, b) => a.amount - b.amount || a.id - b.id,
};

export function applyFilters(expenses, { search, category, type, month, sort }) {
  const needle = search.trim().toLowerCase();
  return inMonth(expenses, month)
    .filter((item) => !category || item.category === category)
    .filter((item) => !type || item.type === type)
    .filter((item) => !needle || item.title.toLowerCase().includes(needle))
    .sort(SORTS[sort] || SORTS.newest);
}

export function byCategory(expenses) {
  return CATEGORIES.map((category) => ({
    category,
    total: totals(expenses.filter((i) => i.category === category && i.type === 'Expense')).expense,
  }));
}

export function byMonth(expenses, count = 6) {
  return monthsIn(expenses)
    .slice(0, count)
    .reverse()
    .map((month) => ({ month, ...totals(inMonth(expenses, month)) }));
}

export function toCSV(expenses) {
  const cell = (value) => {
    let text = String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`; // stop spreadsheet formula injection
    return `"${text.replace(/"/g, '""')}"`;
  };
  const rows = expenses.map((i) => [i.date, i.title, i.category, i.type, i.amount]);
  return [['Date', 'Title', 'Category', 'Type', 'Amount'], ...rows]
    .map((row) => row.map(cell).join(','))
    .join('\r\n');
}
