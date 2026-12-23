import { money, shortDate } from '../lib/ledger.js';

export default function ExpenseItem({ expense, onEdit, onDelete }) {
  const income = expense.type === 'Income';
  return (
    <li className="entry">
      <time dateTime={expense.date}>
        {shortDate(expense.date)}
        <span>{expense.date.slice(0, 4)}</span>
      </time>
      <div className="entry-main">
        <p className="entry-title">{expense.title}</p>
        <p className="muted">
          <span className={`chip chip-${expense.category.toLowerCase()}`}>{expense.category}</span>
          {expense.type}
        </p>
      </div>
      <p className={`entry-amount ${income ? 'in' : 'out'}`}>
        {income ? '+' : '−'} {money(expense.amount)}
      </p>
      <div className="entry-actions">
        <button type="button" onClick={() => onEdit(expense)} aria-label={`Edit ${expense.title}`}>
          Edit
        </button>
        <button type="button" className="delete" onClick={() => onDelete(expense)} aria-label={`Delete ${expense.title}`}>
          Delete
        </button>
      </div>
    </li>
  );
}
