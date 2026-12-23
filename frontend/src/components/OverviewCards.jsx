import Icon from './Icon.jsx';
import Waves from './Waves.jsx';
import { byCategory, daysUntil, money, monthName, shortDate } from '../lib/ledger.js';

export const dueText = (days) => {
  const count = Math.abs(days);
  if (days === 0) return 'Due today';
  return days < 0 ? `Overdue by ${count} ${count === 1 ? 'day' : 'days'}` : `Due in ${count} ${count === 1 ? 'day' : 'days'}`;
};

/** How much of all monthly budgets is used, as a ring and a bar. */
export function BudgetRing({ spent, total, month }) {
  const used = total ? Math.round((spent / total) * 100) : 0;
  const over = used > 100;
  return (
    <section className={`panel ring-card ${over ? 'is-over' : ''}`} aria-labelledby="budget-used">
      <div className="ring-text">
        <h2 id="budget-used">
          <Icon name="target" size={22} />
          Budget used
        </h2>
        {total ? (
          <>
            <p className="figure">{money(spent)}</p>
            <p className="muted">
              of {money(total)} in {monthName(month)}
            </p>
          </>
        ) : (
          <p className="muted">
            No budgets yet. <a href="#budgets">Set a budget</a>
          </p>
        )}
      </div>
      <div className="ring" role="img" aria-label={`${used}% of the budget used`}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="41" />
          {used > 0 && <circle className="ring-value" cx="50" cy="50" r="41" pathLength="100" strokeDasharray={`${Math.min(100, used)} 100`} />}
        </svg>
        <strong>{used}%</strong>
      </div>
      <span className="bar">
        <i style={{ width: `${Math.min(100, used)}%` }} />
      </span>
    </section>
  );
}

/** The next monthly reminder, shown as a card. */
export function NextPayment({ reminders }) {
  const next = [...reminders].sort((a, b) => a.next_date.localeCompare(b.next_date) || a.id - b.id)[0];
  const days = next ? daysUntil(next.next_date) : 0;
  return (
    <section className="panel next-card" aria-labelledby="next-payment">
      <div className="panel-head">
        <h2 id="next-payment">
          <Icon name="calendar" size={22} />
          Next reminder
        </h2>
        <a href="#reminders">View all</a>
      </div>
      {next ? (
        <div className="next-row">
          <div className="pay-card">
            <Waves />
            <strong>{next.title}</strong>
            <span>{next.type}</span>
          </div>
          <div>
            <p className="figure">{money(next.amount)}</p>
            <p className={days <= 0 ? 'out' : 'muted'}>
              {dueText(days)}, {shortDate(next.next_date)}
            </p>
          </div>
        </div>
      ) : (
        <p className="muted">No monthly reminders yet.</p>
      )}
    </section>
  );
}

/** One card per category. The biggest is highlighted; each opens its transactions. */
export function CategoryCards({ expenses, period, onPick }) {
  const categories = byCategory(expenses);
  const total = categories.reduce((sum, c) => sum + c.total, 0);
  const largest = Math.max(...categories.map((c) => c.total));
  return (
    <section aria-label={`Spending by category, ${period}`}>
      <ul className="category-cards">
        {categories.map((c) => {
          const share = total ? Math.round((c.total / total) * 100) : 0;
          return (
            <li key={c.category}>
              <button
                type="button"
                className={`card fill-${c.category.toLowerCase()} ${largest > 0 && c.total === largest ? 'top' : ''}`}
                onClick={() => onPick(c.category)}
              >
                <Icon name={c.category} size={32} />
                <span>{c.category}</span>
                <strong className="figure">{money(c.total)}</strong>
                <span className="bar">
                  <i style={{ width: `${share}%` }} />
                </span>
                <span className="muted">{share}% of spending</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
