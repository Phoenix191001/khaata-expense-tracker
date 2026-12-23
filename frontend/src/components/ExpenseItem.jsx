import Icon from './Icon.jsx';
import { money, shortDate } from '../lib/ledger.js';

/** One record. Without onEdit it is the read-only row used on the overview. */
export default function ExpenseItem({ expense, onEdit, onDelete }) {
  const income = expense.type === 'Income';
  const color = `fill-${expense.category.toLowerCase()}`;
  return (
    <li className={onEdit ? 'entry' : 'entry entry-compact'}>
      <span className={`badge-icon ${income ? 'fill-income' : color}`}>
        <Icon name={income ? 'up' : expense.category} size={24} />
      </span>
      <div className="entry-main">
        <p className="entry-title">{expense.title}</p>
        <p className="muted">
          <time dateTime={expense.date}>
            {shortDate(expense.date)} {expense.date.slice(0, 4)}
          </time>
          , {expense.type}
        </p>
      </div>
      <p className={`entry-amount ${income ? 'in' : 'out'}`}>
        {income ? '+' : '−'} {money(expense.amount)}
      </p>
      <span className={`chip ${color}`}>{expense.category}</span>
      {onEdit && (
        <div className="entry-actions">
          <button type="button" onClick={() => onEdit(expense)} aria-label={`Edit ${expense.title}`}>
            Edit
          </button>
          <button type="button" className="delete" onClick={() => onDelete(expense)} aria-label={`Delete ${expense.title}`}>
            Delete
          </button>
        </div>
      )}
    </li>
  );
}
