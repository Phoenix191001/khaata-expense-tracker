import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import SummaryCards from './components/SummaryCards.jsx';
import ExpenseForm from './components/ExpenseForm.jsx';
import FilterBar from './components/FilterBar.jsx';
import ExpenseList from './components/ExpenseList.jsx';
import Insights from './components/Insights.jsx';
import Modal from './components/Modal.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import { ErrorMessage, Loading, Toast } from './components/Status.jsx';
import AuthForm from './components/AuthForm.jsx';
import Budgets from './components/Budgets.jsx';
import Reminders from './components/Reminders.jsx';
import MonthlyReport from './components/MonthlyReport.jsx';
import { api, session, whenSessionExpires } from './lib/api.js';
import { applyFilters, inPeriod, monthsIn, periodLabel, toCSV, todayISO, totals } from './lib/ledger.js';

const NO_FILTERS = { search: '', category: '', type: '', month: '', from: '', to: '', sort: 'newest' };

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

  const [user, setUser] = useState(() => session.read()?.user || null);
  const [budgets, setBudgets] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [dialog, setDialog] = useState(''); // 'auth', 'reminder' or 'report'
  // Only the newest load may update the screen (the user can sign in or out mid-request).
  const latest = useRef(0);

  const load = useCallback(async () => {
    const mine = ++latest.current;
    setLoading(true);
    setLoadError('');
    try {
      const [records, limits, plans] = await Promise.all([api.list(), api.budgets(), api.reminders()]);
      if (mine !== latest.current) return;
      setExpenses(records);
      setBudgets(limits);
      setReminders(plans);
    } catch (error) {
      if (mine === latest.current) setLoadError(error.message);
    } finally {
      if (mine === latest.current) setLoading(false);
    }
  }, []);

  const switchUser = useCallback(
    (next, message) => {
      session.save(next);
      setUser(next?.user || null);
      setExpenses([]);
      setBudgets([]);
      setReminders([]);
      setFilters(NO_FILTERS);
      setEditing(null);
      setDeleting(null);
      setDialog('');
      setToast(message);
      load();
    },
    [load],
  );

  useEffect(() => {
    whenSessionExpires(() => switchUser(null, 'Your session has ended. Please sign in again.'));
  }, [switchUser]);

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
  const current = { ...filters, month };
  const shown = useMemo(() => applyFilters(expenses, { ...filters, month }), [expenses, filters, month]);
  const periodExpenses = useMemo(
    () => inPeriod(expenses, { month, from: filters.from, to: filters.to }),
    [expenses, month, filters.from, filters.to],
  );
  const summary = useMemo(() => totals(periodExpenses), [periodExpenses]);
  const active = Boolean(filters.search || filters.category || filters.type || month || filters.from || filters.to);
  const thisMonth = todayISO().slice(0, 7);
  const budgetMonth = month || thisMonth;
  const reportMonths = months.includes(thisMonth) ? months : [thisMonth, ...months];
  const resetFilters = () => setFilters({ ...NO_FILTERS, sort: filters.sort });

  const announce = (verb, saved) => {
    const visible = applyFilters([saved], current).length > 0;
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

  async function saveBudget(category, amount) {
    const saved = await api.setBudget(category, amount);
    setBudgets((list) => [...list.filter((b) => b.category !== category), saved]);
    setToast(`${category} budget saved`);
  }

  async function removeBudget(category) {
    await api.removeBudget(category);
    setBudgets((list) => list.filter((b) => b.category !== category));
    setToast(`${category} budget removed`);
  }

  async function addReminder(data) {
    const created = await api.addReminder(data);
    setReminders((list) => [...list, created]);
    setDialog('');
    setToast('Reminder added');
  }

  async function moveReminder(call, id, message) {
    const { reminder, expense } = await call(id);
    setReminders((list) => list.map((r) => (r.id === reminder.id ? reminder : r)));
    if (expense) setExpenses((list) => [expense, ...list]);
    setToast(message);
  }

  async function removeReminder(id) {
    await api.removeReminder(id);
    setReminders((list) => list.filter((r) => r.id !== id));
    setToast('Reminder deleted');
  }

  function exportCSV(rows = shown, name = todayISO()) {
    const blob = new Blob(['\uFEFF', toCSV(rows)], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `khaata-${name}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <>
      <Header
        theme={theme}
        onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        user={user}
        onSignIn={() => setDialog('auth')}
        onSignOut={() => switchUser(null, 'Signed out. Showing the shared demo.')}
      />
      <main className="wrap">
        <h1 className="sr-only">Khaata personal expense tracker</h1>
        {loading ? (
          <Loading />
        ) : loadError ? (
          <ErrorMessage message={loadError} onRetry={load} />
        ) : (
          <>
            <SummaryCards totals={summary} period={periodLabel(current)} />
            <div className="layout">
              <aside className="side">
                <section className="panel" aria-labelledby="add-heading">
                  <h2 id="add-heading">Add an entry</h2>
                  <ExpenseForm key={user?.id || 'demo'} onSubmit={addExpense} submitLabel="Add entry" />
                </section>
                <Reminders
                  reminders={reminders}
                  onAdd={() => setDialog('reminder')}
                  onRecord={(id) => moveReminder(api.recordReminder, id, 'Payment recorded in the ledger')}
                  onSkip={(id) => moveReminder(api.skipReminder, id, 'Moved to next month')}
                  onRemove={removeReminder}
                />
              </aside>
              <section className="book" aria-labelledby="ledger-heading">
                <h2 id="ledger-heading">Ledger</h2>
                <FilterBar
                  filters={current}
                  months={months}
                  onChange={setFilters}
                  onReset={resetFilters}
                  active={active}
                />
                <ExpenseList
                  expenses={shown}
                  total={expenses.length}
                  onEdit={setEditing}
                  onDelete={setDeleting}
                  onExport={() => exportCSV()}
                  onReset={resetFilters}
                  onAdd={() => document.querySelector('.side input[name="title"]')?.focus()}
                />
              </section>
              <aside className="insights">
                <Insights
                  periodExpenses={periodExpenses}
                  allExpenses={expenses}
                  category={filters.category}
                  onPickCategory={(category) => setFilters({ ...filters, category })}
                />
                <Budgets
                  expenses={expenses}
                  month={budgetMonth}
                  budgets={budgets}
                  onSave={saveBudget}
                  onRemove={removeBudget}
                />
                <section className="panel" aria-labelledby="report-heading">
                  <h2 id="report-heading">Monthly report</h2>
                  <button type="button" className="button" onClick={() => setDialog('report')}>
                    View report
                  </button>
                </section>
              </aside>
            </div>
          </>
        )}
      </main>
      <footer className="wrap footer">
        <p>
          {user
            ? 'These records are visible only to your account. This is a student project, so do not enter sensitive information.'
            : 'Shared demo with sample data. Anyone with the link can edit it. Sign in for a ledger of your own.'}
        </p>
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
      {dialog === 'auth' && (
        <Modal title="Your account" onClose={() => setDialog('')}>
          <AuthForm onSignedIn={(next) => switchUser(next, `Signed in as ${next.user.username}`)} />
        </Modal>
      )}
      {dialog === 'reminder' && (
        <Modal title="Add a monthly reminder" onClose={() => setDialog('')}>
          <ExpenseForm onSubmit={addReminder} onCancel={() => setDialog('')} submitLabel="Save reminder" dateLabel="Next due date" />
        </Modal>
      )}
      {dialog === 'report' && (
        <Modal title="Monthly report" onClose={() => setDialog('')}>
          <MonthlyReport
            expenses={expenses}
            budgets={budgets}
            months={reportMonths}
            initial={month || thisMonth}
            onDownload={(report) => exportCSV(report.items, report.month)}
          />
          <button type="button" className="button report-close" onClick={() => setDialog('')}>
            Close
          </button>
        </Modal>
      )}
      <Toast message={toast} />
    </>
  );
}
