import { money } from '../lib/ledger.js';

export default function SummaryCards({ totals, period }) {
  const { income, expense, balance } = totals;
  const used = income > 0 ? Math.min(100, (expense / income) * 100) : expense > 0 ? 100 : 0;
  const note =
    income === 0 && expense === 0
      ? 'Nothing recorded yet'
      : income === 0
        ? 'Spending with no income recorded'
        : `You have spent ${Math.round((expense / income) * 100)}% of your income`;

  return (
    <section className="summary" aria-label={`Summary for ${period}`}>
      <article className="card card-balance">
        <h2>Balance</h2>
        <p className={`figure ${balance < 0 ? 'negative' : ''}`} data-testid="balance">
          {money(balance)}
        </p>
        <div className="meter" role="img" aria-label={note}>
          <span className={expense > income ? 'over' : ''} style={{ width: `${used}%` }} />
        </div>
        <p className="muted">
          {note}. Showing {period}.
        </p>
      </article>
      <article className="card">
        <h2>Total income</h2>
        <p className="figure in" data-testid="income">
          {money(income)}
        </p>
      </article>
      <article className="card">
        <h2>Total expense</h2>
        <p className="figure out" data-testid="expense">
          {money(expense)}
        </p>
      </article>
    </section>
  );
}
