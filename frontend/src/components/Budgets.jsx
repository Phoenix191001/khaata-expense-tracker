import { useState } from 'react';
import { CATEGORIES, byCategory, inMonth, money, monthName } from '../lib/ledger.js';

/** Monthly limit per category, with progress for one month. */
export default function Budgets({ expenses, month, budgets, onSave, onRemove }) {
  const [category, setCategory] = useState('Food');
  const [amount, setAmount] = useState('');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const spent = byCategory(inMonth(expenses, month));

  async function run(work) {
    setBusy(true);
    setFailure('');
    try {
      await work();
    } catch (error) {
      setFailure(error.message);
    } finally {
      setBusy(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    if (!/^\d+(\.\d{1,2})?$/.test(amount.trim()) || Number(amount) <= 0) {
      return setFailure('Enter a budget greater than 0, with up to 2 decimals');
    }
    run(async () => {
      await onSave(category, Number(amount));
      setAmount('');
    });
  }

  return (
    <section className="panel" aria-labelledby="budgets-heading">
      <h2 id="budgets-heading">Budgets for {monthName(month)}</h2>
      {budgets.length === 0 && <p className="muted">No budgets yet. Set a monthly limit below.</p>}
      <ul className="budget-list">
        {CATEGORIES.map((name) => {
          const budget = budgets.find((b) => b.category === name);
          if (!budget) return null;
          const used = spent.find((c) => c.category === name).total;
          const left = Math.round((budget.amount - used) * 100) / 100;
          return (
            <li key={name}>
              <span>{name}</span>
              <button type="button" className="link-button" disabled={busy} onClick={() => run(() => onRemove(name))} aria-label={`Remove ${name} budget`}>
                Remove
              </button>
              <span className="bar" role="progressbar" aria-label={`${name} budget used`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round((used / budget.amount) * 100))}>
                <i className={left < 0 ? 'fill-over' : `fill-${name.toLowerCase()}`} style={{ width: `${Math.min(100, (used / budget.amount) * 100)}%` }} />
              </span>
              <span className={`wide ${left < 0 ? 'out' : 'muted'}`}>
                {money(used)} of {money(budget.amount)}. {left < 0 ? `Over by ${money(-left)}` : `${money(left)} left`}
              </span>
            </li>
          );
        })}
      </ul>
      <form className="budget-form" onSubmit={submit} noValidate>
        <label>
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Monthly limit
          <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="0" />
        </label>
        <button type="submit" className="button" disabled={busy}>
          Set budget
        </button>
      </form>
      {failure && (
        <p className="form-error" role="alert">
          {failure}
        </p>
      )}
    </section>
  );
}
