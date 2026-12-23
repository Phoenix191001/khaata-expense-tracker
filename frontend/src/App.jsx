import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Sidebar, { VIEWS } from './components/Sidebar.jsx';
import Icon from './components/Icon.jsx';
import ExpenseItem from './components/ExpenseItem.jsx';
import { CategoryDonut, IncomeExpense, SpendingTrend } from './components/Charts.jsx';
import { BudgetRing, CategoryCards, NextPayment } from './components/OverviewCards.jsx';
import SummaryCards from './components/SummaryCards.jsx';
import ExpenseForm from './components/ExpenseForm.jsx';
import FilterBar from './components/FilterBar.jsx';
import ExpenseList from './components/ExpenseList.jsx';
import Modal from './components/Modal.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import { ErrorMessage, Loading, Toast } from './components/Status.jsx';
import AuthPage from './components/AuthPage.jsx';
import AccountPage from './components/AccountPage.jsx';
import AdminPage from './components/AdminPage.jsx';
import Budgets from './components/Budgets.jsx';
import Reminders from './components/Reminders.jsx';
import MonthlyReport from './components/MonthlyReport.jsx';
import InstallButton from './components/InstallButton.jsx';
import { layoutFor, nextView } from './lib/device.js';
import { applyTheme, readTheme, saveTheme } from './lib/theme.js';
import { api, session, whenSessionExpires } from './lib/api.js';
import {
  applyFilters,
  daysUntil,
  inMonth,
  inPeriod,
  monthName,
  money,
  monthsIn,
  periodLabel,
  shortDate,
  toCSV,
  todayISO,
  totals,
} from './lib/ledger.js';

const NO_FILTERS = { search: '', category: '', type: '', month: '', from: '', to: '', sort: 'newest' };

const TITLES = {
  ...Object.fromEntries(VIEWS.map((v) => [v.id, v.label])),
  account: 'Your account',
  admin: 'Admin',
  login: 'Log in',
  signup: 'Sign up',
};
/** The plain address opens the sign-up page (or the overview for someone already logged in). */
const viewFromHash = () => {
  const id = window.location.hash.slice(1);
  return Object.hasOwn(TITLES, id) ? id : 'signup';
};
/** Guests get the login page instead of account pages; the login page is not shown to someone logged in. */
const allowedView = (view, user) => {
  if (user) return view === 'login' || view === 'signup' ? 'overview' : view;
  return view === 'account' || view === 'admin' ? 'login' : view;
};

/** onViewMode is null when the app is already inside the mobile view. */
export default function App({ viewMode, onViewMode }) {
  const [address, setAddress] = useState(viewFromHash);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filters, setFilters] = useState(NO_FILTERS);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [toast, setToast] = useState('');
  const [theme, setTheme] = useState(readTheme);
  const [width, setWidth] = useState(window.innerWidth);

  const [user, setUser] = useState(() => session.read()?.user || null);
  const view = allowedView(address, user);
  const [budgets, setBudgets] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [dialog, setDialog] = useState(''); // 'entry' or 'reminder'
  // Only the newest load may update the screen (the user can log in or out mid-request).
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
    whenSessionExpires(() => {
      setAddress((current) => (current === 'signup' ? 'login' : current)); // they already have an account
      switchUser(null, 'Your session has ended. Please log in again.');
    });
  }, [switchUser]);

  // An admin may have changed this account's role since the last visit.
  useEffect(() => {
    const saved = session.read();
    if (!saved) return;
    api
      .me()
      .then((fresh) => {
        if (session.read()?.token !== saved.token) return;
        session.save({ ...saved, user: fresh.user });
        setUser(fresh.user);
      })
      .catch(() => {}); // the ledger request reports connection problems
  }, []);

  function logIn(next) {
    const start = next.user.role === 'admin' ? 'admin' : 'overview';
    window.location.hash = start;
    setAddress(start);
    switchUser(next, `Logged in as ${next.user.username}`);
  }

  function logOut() {
    window.location.hash = 'login';
    setAddress('login');
    switchUser(null, 'You are logged out');
  }

  useEffect(() => {
    document.title = view === 'overview' ? 'Khaata' : `${TITLES[view]} | Khaata`;
  }, [view]);

  // Fetch the records when the app first loads.
  useEffect(() => {
    load();
  }, [load]);

  // Each page has its own address (#budgets), so reload and the back button work.
  useEffect(() => {
    const follow = () => {
      setAddress(viewFromHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, []);

  useEffect(() => applyTheme(theme), [theme]);

  function switchTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    saveTheme(next);
  }

  // Follow the screen when the window is resized or the device is turned.
  useEffect(() => {
    const measure = () => setWidth(window.innerWidth);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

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
    setDialog('');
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

  const ranged = Boolean(filters.from || filters.to);
  const previousMonth = new Date(Date.UTC(Number(budgetMonth.slice(0, 4)), Number(budgetMonth.slice(5)) - 2, 1))
    .toISOString()
    .slice(0, 7);
  // Month-on-month change. Not shown for a custom date range, which has no "previous month".
  const compare = ranged
    ? null
    : {
        now: totals(inMonth(expenses, budgetMonth)),
        before: months.includes(previousMonth) ? totals(inMonth(expenses, previousMonth)) : null,
        label: `${monthName(budgetMonth, 'short')} vs ${monthName(previousMonth, 'short')}`,
      };
  const budgetTotal = budgets.reduce((sum, b) => sum + b.amount, 0);
  const budgetSpent = totals(
    inMonth(expenses, budgetMonth).filter((e) => budgets.some((b) => b.category === e.category)),
  ).expense;
  const due = reminders.filter((r) => daysUntil(r.next_date) <= 7).length;
  const recent = applyFilters(periodExpenses, NO_FILTERS).slice(0, 6);
  const cards = <SummaryCards totals={summary} period={periodLabel(current)} compare={compare} />;
  const pickCategory = (category) => {
    setFilters({ ...filters, category: filters.category === category ? '' : category });
    window.location.hash = 'transactions';
  };
  const reminderList = (
    <Reminders
      reminders={reminders}
      onAdd={() => setDialog('reminder')}
      onRecord={(id) => moveReminder(api.recordReminder, id, 'Payment recorded in the ledger')}
      onSkip={(id) => moveReminder(api.skipReminder, id, 'Moved to next month')}
      onRemove={removeReminder}
    />
  );
  const donut = (
    <CategoryDonut
      expenses={periodExpenses}
      period={periodLabel(current)}
      category={filters.category}
      onPick={pickCategory}
    />
  );

  const otherView = onViewMode && nextView(viewMode, width, window.matchMedia('(pointer: coarse)').matches);

  const pages = {
    overview: () => (
      <>
        {cards}
        <div className="grid-mid">
          <IncomeExpense expenses={expenses} />
          <div className="stack">
            <BudgetRing spent={budgetSpent} total={budgetTotal} month={budgetMonth} />
            <NextPayment reminders={reminders} />
          </div>
        </div>
        <CategoryCards
          expenses={periodExpenses}
          period={periodLabel(current)}
          onPick={(category) => {
            setFilters({ ...filters, category });
            window.location.hash = 'transactions';
          }}
        />
        <section className="panel" aria-labelledby="recent-heading">
          <div className="panel-head">
            <h2 id="recent-heading">Recent transactions</h2>
            <a href="#transactions">View all</a>
          </div>
          {recent.length === 0 ? (
            <div className="empty">
              <p>Your ledger is empty. No income or expenses have been recorded yet.</p>
              <button type="button" className="button primary" onClick={() => setDialog('entry')}>
                Add your first entry
              </button>
            </div>
          ) : (
            <ul className="ledger">
              {recent.map((expense) => (
                <ExpenseItem key={expense.id} expense={expense} />
              ))}
            </ul>
          )}
        </section>
      </>
    ),
    transactions: () => (
      <>
        {cards}
        <section className="panel book" aria-labelledby="ledger-heading">
          <h2 id="ledger-heading">Ledger</h2>
          <FilterBar filters={current} months={months} onChange={setFilters} onReset={resetFilters} active={active} />
          <ExpenseList
            expenses={shown}
            total={expenses.length}
            onEdit={setEditing}
            onDelete={setDeleting}
            onExport={() => exportCSV()}
            onReset={resetFilters}
            onAdd={() => setDialog('entry')}
          />
        </section>
      </>
    ),
    budgets: () => (
      <div className="grid-2">
        <Budgets expenses={expenses} month={budgetMonth} budgets={budgets} onSave={saveBudget} onRemove={removeBudget} />
        {donut}
      </div>
    ),
    reminders: () => <div className="narrow">{reminderList}</div>,
    reports: () => (
      <div className="grid-2">
        <MonthlyReport
          key={budgetMonth}
          expenses={expenses}
          budgets={budgets}
          months={reportMonths}
          initial={budgetMonth}
          onDownload={(report) => exportCSV(report.items, report.month)}
        />
        <div className="stack">
          <SpendingTrend expenses={expenses} month={budgetMonth} />
          <IncomeExpense expenses={expenses} />
        </div>
      </div>
    ),
  };

  // Pages that do not need the ledger to be loaded.
  let ownPage = null;
  if (view === 'account') {
    const keep = (next) => {
      session.save(next);
      setToast('Password changed');
    };
    ownPage = <AccountPage user={user} onSession={keep} onLogOut={logOut} />;
  }
  if (view === 'admin') {
    ownPage =
      user.role === 'admin' ? (
        <AdminPage user={user} onMessage={setToast} />
      ) : (
        <section className="panel empty">
          <p>Only admins can open this page.</p>
          <a className="button primary" href="#overview">
            Go to your overview
          </a>
        </section>
      );
  }

  if (view === 'login' || view === 'signup') {
    return (
      <>
        <AuthPage creating={view === 'signup'} onLoggedIn={logIn} />
        <Toast message={toast} />
      </>
    );
  }

  return (
    <div className="app">
      <Sidebar view={view} admin={user?.role === 'admin'} />
      <div className="content">
        <header className="utility">
          <p className="brand">
            <Icon name="logo" size={28} />
            Khaata
          </p>
          {onViewMode && <InstallButton />}
          {otherView && (
            <button
              type="button"
              className="round"
              onClick={() => onViewMode(otherView.mode)}
              aria-label={otherView.label}
              title={otherView.label}
            >
              <Icon name={otherView.label === 'Mobile view' ? 'phone' : 'desktop'} />
            </button>
          )}
          <a className="round" href="#reminders" aria-label={`Reminders, ${due} due within 7 days`}>
            <Icon name="bell" />
            {due > 0 && <span className="dot-badge">{due}</span>}
          </a>
          <button
            type="button"
            className="round"
            onClick={switchTheme}
            aria-label={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'theme'} />
          </button>
          <a className="account" href={user ? '#account' : '#login'} title={user ? 'Your account' : undefined}>
            <Icon name={user?.role === 'admin' ? 'shield' : 'user'} />
            <span className="button-label">{user ? user.username : 'Log in'}</span>
          </a>
        </header>
        <div className="topbar">
          <div>
            {view === 'overview' ? (
              <>
                <h1>
                  Hi <span>{user ? user.username : 'there'}</span>,
                </h1>
                <p className="lead">Here’s your financial overview.</p>
              </>
            ) : (
              <h1>{TITLES[view]}</h1>
            )}
          </div>
          {!ownPage && !loading && !loadError && (
            <div className="topbar-actions">
              <label>
                <span className="sr-only">Period</span>
                <select value={month} onChange={(e) => setFilters({ ...filters, month: e.target.value, from: '', to: '' })}>
                  <option value="">{ranged ? 'Custom dates' : 'All time'}</option>
                  {months.map((m) => (
                    <option key={m} value={m}>
                      {monthName(m)}
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" className="button primary" onClick={() => setDialog('entry')}>
                <Icon name="plus" size={18} />
                New entry
              </button>
            </div>
          )}
        </div>
        <main>
          {ownPage ? ownPage : loading ? <Loading /> : loadError ? <ErrorMessage message={loadError} onRetry={load} /> : pages[view]()}
        </main>
        <footer className="footer">
          <p>
            {user
              ? 'These records are visible only to your account. This is a student project, so do not enter sensitive information.'
              : 'Shared demo with sample data. Anyone with the link can edit it. Log in for a ledger of your own.'}
          </p>
          <p>
            {viewMode === 'desktop'
              ? 'Showing the desktop view.'
              : `Showing the ${layoutFor(width)} layout, chosen for your screen size.`}
          </p>
        </footer>
      </div>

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
        <ConfirmDialog
          title="Delete this entry?"
          confirmLabel="Delete entry"
          onConfirm={deleteExpense}
          onClose={() => setDeleting(null)}
        >
          <strong>{deleting.title}</strong>, {money(deleting.amount)} on {shortDate(deleting.date)}. This cannot be undone.
        </ConfirmDialog>
      )}
      {dialog === 'entry' && (
        <Modal title="Add an entry" onClose={() => setDialog('')}>
          <ExpenseForm onSubmit={addExpense} onCancel={() => setDialog('')} submitLabel="Add entry" />
        </Modal>
      )}
      {dialog === 'reminder' && (
        <Modal title="Add a monthly reminder" onClose={() => setDialog('')}>
          <ExpenseForm onSubmit={addReminder} onCancel={() => setDialog('')} submitLabel="Save reminder" dateLabel="Next due date" />
        </Modal>
      )}
      <Toast message={toast} />
    </div>
  );
}
