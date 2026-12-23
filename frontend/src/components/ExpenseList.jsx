import ExpenseItem from './ExpenseItem.jsx';
import { money, totals } from '../lib/ledger.js';

export default function ExpenseList({ expenses, total, onEdit, onDelete, onExport, onAdd, onReset }) {
  if (total === 0) {
    return (
      <div className="empty">
        <p>Your ledger is empty. No income or expenses have been recorded yet.</p>
        <button type="button" className="button primary" onClick={onAdd}>
          Add your first entry
        </button>
      </div>
    );
  }
  if (expenses.length === 0) {
    return (
      <div className="empty">
        <p>No entries match your search and filters.</p>
        <button type="button" className="button" onClick={onReset}>
          Show all entries
        </button>
      </div>
    );
  }
  const shown = totals(expenses);
  return (
    <>
      <div className="list-head">
        <p role="status">
          {expenses.length} of {total} {total === 1 ? 'entry' : 'entries'}, net {money(shown.balance)}
        </p>
        <button type="button" className="link-button" onClick={onExport}>
          Download CSV
        </button>
      </div>
      <ul className="ledger">
        {expenses.map((expense) => (
          <ExpenseItem key={expense.id} expense={expense} onEdit={onEdit} onDelete={onDelete} />
        ))}
      </ul>
    </>
  );
}
