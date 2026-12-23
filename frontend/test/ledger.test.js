import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate, money, totals, applyFilters, toCSV, byMonth, monthReport, daysUntil, periodLabel } from '../src/lib/ledger.js';

const rows = [
  { id: 1, title: 'Allowance', amount: 100.1, category: 'Other', date: '2026-11-01', type: 'Income' },
  { id: 2, title: 'Lunch', amount: 0.2, category: 'Food', date: '2026-12-02', type: 'Expense' },
  { id: 3, title: '=HYPERLINK("x")', amount: 0.1, category: 'Food', date: '2026-12-03', type: 'Expense' },
];
const all = { search: '', category: '', type: '', month: '', from: '', to: '', sort: 'newest' };

test('validation catches empty and invalid fields', () => {
  const bad = { title: ' ', amount: '-1', category: 'Rent', date: '2026-02-30', type: '' };
  assert.deepEqual(Object.keys(validate(bad)), ['title', 'amount', 'category', 'date', 'type']);
  assert.deepEqual(validate({ title: 'Tea', amount: '50.5', category: 'Food', date: '2026-12-01', type: 'Expense' }), {});
});

test('totals do not drift with decimals', () => {
  assert.deepEqual(totals(rows), { income: 100.1, expense: 0.3, balance: 99.8 });
  assert.equal(money(-1234.5), '−Rs 1,234.50');
});

test('filters and sorting', () => {
  assert.deepEqual(applyFilters(rows, all).map((r) => r.id), [3, 2, 1]);
  assert.deepEqual(applyFilters(rows, { ...all, category: 'Food', sort: 'highest' }).map((r) => r.id), [2, 3]);
  assert.deepEqual(applyFilters(rows, { ...all, month: '2026-11' }).map((r) => r.id), [1]);
  assert.deepEqual(applyFilters(rows, { ...all, search: 'LUN' }).map((r) => r.id), [2]);
  assert.deepEqual(byMonth(rows).map((m) => m.month), ['2026-11', '2026-12']);
});

test('CSV export neutralises spreadsheet formulas and escapes quotes', () => {
  assert.match(toCSV(rows), /"'=HYPERLINK\(""x""\)"/);
});

test('date range, monthly report and reminder days', () => {
  assert.deepEqual(applyFilters(rows, { ...all, from: '2026-12-03', to: '2026-12-31' }).map((r) => r.id), [3]);
  assert.equal(periodLabel(all), 'all time');
  assert.equal(periodLabel({ ...all, from: '2026-11-01', to: '2026-11-30' }), '1 Nov 2026 to 30 Nov 2026');
  const report = monthReport(rows, '2026-12');
  assert.deepEqual([report.count, report.expense, report.largest.id, report.previous], [2, 0.3, 2, '2026-11']);
  assert.equal(money(5), 'Rs 5.00');
  assert.equal(daysUntil('2027-01-02', '2026-12-30'), 3);
});
