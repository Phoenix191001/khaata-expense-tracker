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
  const text = Math.abs(value).toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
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

/** The chosen month, or a from/to date range. Either end of the range may be empty. */
export const inPeriod = (expenses, { month, from, to }) =>
  inMonth(expenses, month).filter((item) => (!from || item.date >= from) && (!to || item.date <= to));

export function periodLabel({ month, from, to }) {
  const full = (iso) => `${shortDate(iso)} ${iso.slice(0, 4)}`;
  if (month) return monthName(month);
  if (from && to) return `${full(from)} to ${full(to)}`;
  if (from) return `from ${full(from)}`;
  if (to) return `up to ${full(to)}`;
  return 'all time';
}

export function applyFilters(expenses, filters) {
  const { search, category, type, sort } = filters;
  const needle = search.trim().toLowerCase();
  return inPeriod(expenses, filters)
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


/** Everything the monthly report shows, from the full list of records. */
export function monthReport(expenses, month) {
  const items = inMonth(expenses, month);
  const [year, number] = month.split('-').map(Number);
  const previous = new Date(Date.UTC(year, number - 2, 1)).toISOString().slice(0, 7);
  const spent = items.filter((i) => i.type === 'Expense');
  return {
    month,
    count: items.length,
    ...totals(items),
    largest: spent.reduce((top, i) => (!top || i.amount > top.amount ? i : top), null),
    categories: byCategory(items),
    previous,
    previousExpense: totals(inMonth(expenses, previous)).expense,
    items,
  };
}

/** Days from `today` until `date`: negative when it is overdue. */
export const daysUntil = (date, today = todayISO()) => Math.round((utcDate(date) - utcDate(today)) / 86_400_000);

/** Running total of spending for each day of a month, up to today or the last recorded day. */
export function dailySpend(expenses, month, today = todayISO()) {
  const spent = inMonth(expenses, month).filter((i) => i.type === 'Expense');
  const [year, number] = month.split('-').map(Number);
  let last = new Date(Date.UTC(year, number, 0)).getUTCDate();
  if (today.startsWith(month)) {
    last = Math.max(Number(today.slice(8)), ...spent.map((i) => Number(i.date.slice(8))));
  }
  let paisa = 0;
  return Array.from({ length: last }, (_, index) => {
    const date = `${month}-${String(index + 1).padStart(2, '0')}`;
    for (const item of spent) if (item.date === date) paisa += Math.round(item.amount * 100);
    return { date, total: paisa / 100 };
  });
}
