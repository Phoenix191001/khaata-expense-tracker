import Icon from './Icon.jsx';
import Waves from './Waves.jsx';
import { money } from '../lib/ledger.js';

function Delta({ delta, upIsGood }) {
  if (!delta) return null;
  const { now, before, label } = delta;
  if (!before) return <p className="delta">No earlier month to compare</p>;
  const change = ((now - before) / Math.abs(before)) * 100;
  const up = change >= 0;
  return (
    <p className="delta">
      <span className={up === upIsGood ? 'good' : 'bad'}>
        <Icon name={up ? 'up' : 'down'} size={14} />
        {Math.abs(change).toFixed(1)}%
      </span>
      {label}
    </p>
  );
}

const CARDS = [
  { id: 'balance', title: 'Total balance', upIsGood: true },
  { id: 'income', title: 'Income', icon: 'income', upIsGood: true },
  { id: 'expense', title: 'Expenses', icon: 'up', upIsGood: false },
];

/** Balance, income and expense for the chosen period, with the month-on-month change. */
export default function SummaryCards({ totals, period, compare }) {
  return (
    <section className="summary" aria-label={`Summary for ${period}`}>
      {CARDS.map((card) => (
        <article key={card.id} className={`card card-${card.id}`}>
          {card.id === 'balance' && <Waves />}
          <h2>
            {card.icon && <Icon name={card.icon} size={26} />}
            {card.title}
          </h2>
          <p className="figure" data-testid={card.id}>
            {money(totals[card.id])}
          </p>
          <p className="period">{period}</p>
          <Delta
            delta={compare && { now: compare.now[card.id], before: compare.before?.[card.id], label: compare.label }}
            upIsGood={card.upIsGood}
          />
        </article>
      ))}
    </section>
  );
}
