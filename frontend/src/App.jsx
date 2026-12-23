import { useCallback, useEffect, useMemo, useState } from 'react';
import Header from './components/Header.jsx';
import SummaryCards from './components/SummaryCards.jsx';
import ExpenseForm from './components/ExpenseForm.jsx';
import FilterBar from './components/FilterBar.jsx';
import ExpenseList from './components/ExpenseList.jsx';
import Insights from './components/Insights.jsx';
import Modal from './components/Modal.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import { ErrorMessage, Loading, Toast } from './components/Status.jsx';
import { api } from './lib/api.js';
import { applyFilters, inMonth, monthName, monthsIn, toCSV, todayISO, totals } from './lib/ledger.js';

const NO_FILTERS = { search: '', category: '', type: '', month: '', sort: 'newest' };

function initialTheme() {
  try {
    const saved = localStorage.getItem('khaata-theme');
    if (saved) return saved;
  } catch {
    /* storage can be blocked; fall through to the system setting */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function App() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filters, setFilters] = useState(NO_FILTERS);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [toast, setToast] = useState('');
  const [theme, setTheme] = useState(initialTheme);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setExpenses(await api.list());
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch the records when the app first loads.
  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('khaata-theme', theme);
    } catch {
      /* not important if it cannot be saved */
    }
  }, [theme]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const months = useMemo(() => monthsIn(expenses), [expenses]);
  // If the last entry of the chosen month is deleted, go back to all time.
  const month = months.includes(filters.month) ? filters.month : '';
  const shown = useMemo(() => applyFilters(expenses, { ...filters, month }), [expenses, filters, month]);
  const periodExpenses = useMemo(() => inMonth(expenses, month), [expenses, month]);
  const summary = useMemo(() => totals(periodExpenses), [periodExpenses]);
  const active = Boolean(filters.search || filters.category || filters.type || month);

  const announce = (verb, saved) => {
    const visible = applyFilters([saved], { ...filters, month }).length > 0;
    setToast(visible ? `Entry ${verb}` : `Entry ${verb}. Your filters are hiding it.`);
  };

  async function addExpense(data) {
    const created = await api.create(data);
    setExpenses((list) => [created, ...list]);
    announce('added', created);
  }

  async function saveExpense(data) {
    try {
      const saved = await api.update(editing.id, data);
      setExpenses((list) => list.map((item) => (item.id === saved.id ? saved : item)));
      setEditing(null);
      announce('updated', saved);
    } catch (error) {
      if (error.status !== 404) throw error;
      forget(editing.id, 'That entry was already deleted');
      setEditing(null);
    }
  }

  function forget(id, message) {
    setExpenses((list) => list.filter((item) => item.id !== id));
    setToast(message);
  }

  async function deleteExpense() {
    const { id } = deleting;
    try {
      await api.remove(id);
      forget(id, 'Entry deleted');
    } catch (error) {
      if (error.status !== 404) throw error;
      forget(id, 'That entry was already deleted');
    }
    setDeleting(null);
  }

  function exportCSV() {
    const blob = new Blob(['\uFEFF', toCSV(shown)], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `khaata-${todayISO()}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <>
      <Header theme={theme} onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
      <main className="wrap">
        <h1 className="sr-only">Khaata personal expense tracker</h1>
        {loading ? (
          <Loading />
        ) : loadError ? (
          <ErrorMessage message={loadError} onRetry={load} />
        ) : (
          <>
            <SummaryCards totals={summary} period={month ? monthName(month) : 'all time'} />
            <div className="layout">
              <aside className="side">
                <section className="panel" aria-labelledby="add-heading">
                  <h2 id="add-heading">Add an entry</h2>
                  <ExpenseForm onSubmit={addExpense} submitLabel="Add entry" />
                </section>
              </aside>
              <section className="book" aria-labelledby="ledger-heading">
                <h2 id="ledger-heading">Ledger</h2>
                <FilterBar
                  filters={{ ...filters, month }}
                  months={months}
                  onChange={setFilters}
                  onReset={() => setFilters({ ...NO_FILTERS, sort: filters.sort })}
                  active={active}
                />
                <ExpenseList
                  expenses={shown}
                  total={expenses.length}
                  onEdit={setEditing}
                  onDelete={setDeleting}
                  onExport={exportCSV}
                />
              </section>
              <aside className="insights">
                <Insights
                  periodExpenses={periodExpenses}
                  allExpenses={expenses}
                  category={filters.category}
                  onPickCategory={(category) => setFilters({ ...filters, category })}
                />
              </aside>
            </div>
          </>
        )}
      </main>
      <footer className="wrap footer">
        <p>Demo project with sample data. Anyone with the link can edit it, so do not enter private information.</p>
      </footer>

      {editing && (
        <Modal title="Edit entry" onClose={() => setEditing(null)}>
          <ExpenseForm
            expense={editing}
            onSubmit={saveExpense}
            onCancel={() => setEditing(null)}
            submitLabel="Save changes"
          />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog expense={deleting} onConfirm={deleteExpense} onClose={() => setDeleting(null)} />
      )}
      <Toast message={toast} />
    </>
  );
}
