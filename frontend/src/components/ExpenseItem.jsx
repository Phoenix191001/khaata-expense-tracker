import Icon from './Icon.jsx';
import { money, shortDate } from '../lib/ledger.js';

export default function ExpenseItem({ expense, onEdit, onDelete }) {
  const income = expense.type === 'Income';
  return (
    <li className={onEdit ? 'entry' : 'entry entry-compact'}>
      <span className={`badge-icon fill-${expense.category.toLowerCase()}`}>
        <Icon name={expense.category} />
      </span>
      <div className="entry-main">
        <p className="entry-title">{expense.title}</p>
        <p className="muted">
          <time dateTime={expense.date}>
            {shortDate(expense.date)} {expense.date.slice(0, 4)}
          </time>
          <span className={`chip fill-${expense.category.toLowerCase()}`}>{expense.category}</span>
          <span>{expense.type}</span>
        </p>
      </div>
      <p className={`entry-amount ${income ? 'in' : 'out'}`}>
        {income ? '+' : '−'} {money(expense.amount)}
      </p>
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
