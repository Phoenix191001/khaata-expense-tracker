import { byCategory, byMonth, money, monthName } from '../lib/ledger.js';

export default function Insights({ periodExpenses, allExpenses, category, onPickCategory }) {
  const categories = byCategory(periodExpenses);
  const largest = Math.max(1, ...categories.map((c) => c.total));
  const months = byMonth(allExpenses);
  const peak = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));

  return (
    <>
      <section className="panel" aria-labelledby="by-category">
        <h2 id="by-category">Spending by category</h2>
        <ul className="bars">
          {categories.map((c) => (
            <li key={c.category}>
              <button
                type="button"
                aria-pressed={category === c.category}
                onClick={() => onPickCategory(category === c.category ? '' : c.category)}
              >
                <span>{c.category}</span>
                <span>{money(c.total)}</span>
                <span className="bar">
                  <i className={`fill-${c.category.toLowerCase()}`} style={{ width: `${(c.total / largest) * 100}%` }} />
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="muted">Select a category to filter the ledger.</p>
      </section>

      {months.length > 0 && (
        <section className="panel" aria-labelledby="by-month">
          <h2 id="by-month">Month by month</h2>
          <div className="months">
            {months.map((m) => (
              <figure key={m.month} title={`Income ${money(m.income)}, expense ${money(m.expense)}`}>
                <div className="columns" role="img" aria-label={`${monthName(m.month)}: income ${money(m.income)}, expense ${money(m.expense)}`}>
                  <i className="col-in" style={{ height: `${(m.income / peak) * 100}%` }} />
                  <i className="col-out" style={{ height: `${(m.expense / peak) * 100}%` }} />
                </div>
                <figcaption>{monthName(m.month, 'short')}</figcaption>
              </figure>
            ))}
          </div>
          <p className="legend">
            <span className="key col-in" /> Income <span className="key col-out" /> Expense
          </p>
        </section>
      )}
    </>
  );
}
