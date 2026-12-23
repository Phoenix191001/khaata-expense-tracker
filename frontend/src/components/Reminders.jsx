import { useState } from 'react';
import { daysUntil, money, shortDate } from '../lib/ledger.js';

const when = (days) =>
  days < 0 ? `Overdue by ${-days} ${days === -1 ? 'day' : 'days'}` : days === 0 ? 'Due today' : `Due in ${days} ${days === 1 ? 'day' : 'days'}`;

/** Payments that repeat every month. */
export default function Reminders({ reminders, onAdd, onRecord, onSkip, onRemove }) {
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(null);
  const sorted = [...reminders].sort((a, b) => a.next_date.localeCompare(b.next_date) || a.id - b.id);
  const due = sorted.filter((r) => daysUntil(r.next_date) <= 7).length;

  async function run(id, work) {
    setBusy(id);
    setFailure('');
    try {
      await work();
    } catch (error) {
      setFailure(error.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="panel" aria-labelledby="reminders-heading">
      <h2 id="reminders-heading">Monthly reminders</h2>
      <p className="muted">
        {reminders.length === 0 ? 'Add rent, bills or allowance that repeat every month.' : `${due} due within 7 days`}
      </p>
      <ul className="reminder-list">
        {sorted.map((r) => {
          const days = daysUntil(r.next_date);
          return (
            <li key={r.id}>
              <p className="entry-title">{r.title}</p>
              <p className={days <= 0 ? 'out' : 'muted'}>
                {when(days)} ({shortDate(r.next_date)}). {r.type} {money(r.amount)}
              </p>
              <div className="entry-actions">
                <button type="button" disabled={busy === r.id} onClick={() => run(r.id, () => onRecord(r.id))} aria-label={`Record ${r.title}`}>
                  Record
                </button>
                <button type="button" disabled={busy === r.id} onClick={() => run(r.id, () => onSkip(r.id))} aria-label={`Skip ${r.title}`}>
                  Skip
                </button>
                <button type="button" className="delete" disabled={busy === r.id} onClick={() => run(r.id, () => onRemove(r.id))} aria-label={`Delete reminder ${r.title}`}>
                  Delete
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {failure && (
        <p className="form-error" role="alert">
          {failure}
        </p>
      )}
      <button type="button" className="button add-reminder" onClick={onAdd}>
        Add reminder
      </button>
    </section>
  );
}
