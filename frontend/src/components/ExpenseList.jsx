import ExpenseItem from './ExpenseItem.jsx';
import { money, totals } from '../lib/ledger.js';

export default function ExpenseList({ expenses, total, onEdit, onDelete, onExport }) {
  if (total === 0) {
    return <p className="empty">Your ledger is empty. Add your first entry with the form.</p>;
  }
  if (expenses.length === 0) {
    return <p className="empty">No entries match these filters. Clear the filters to see everything.</p>;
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
