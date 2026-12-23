import Icon from './Icon.jsx';
import { money } from '../lib/ledger.js';

/** A tiny trend line under a figure. The figure itself carries the value. */
function Spark({ values }) {
  if (values.length < 2) return null;
  const low = Math.min(...values);
  const range = Math.max(...values) - low || 1;
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 100},${26 - ((v - low) / range) * 22}`).join(' ');
  return (
    <svg className="spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={`0,28 ${points} 100,28`} />
      <polyline points={points} />
    </svg>
  );
}

function Delta({ delta, upIsGood }) {
  if (!delta) return null;
  const { now, before, label } = delta;
  if (!before) return <p className="delta muted">No earlier data to compare</p>;
  const change = ((now - before) / Math.abs(before)) * 100;
  const up = change >= 0;
  return (
    <p className="delta">
      <span className={up === upIsGood ? 'good' : 'bad'}>
        <Icon name={up ? 'up' : 'down'} size={13} />
        {Math.abs(change).toFixed(1)}%
      </span>
      {label}
    </p>
  );
}

/** Balance, income and expense for the chosen period; `trend` and `compare` come from monthly totals. */
export default function SummaryCards({ totals, period, trend, compare, children }) {
  const cards = [
    { id: 'balance', title: 'Balance', icon: 'wallet', upIsGood: true },
    { id: 'income', title: 'Total income', icon: 'down', upIsGood: true },
    { id: 'expense', title: 'Total expense', icon: 'up', upIsGood: false },
  ];
  return (
    <section className="summary" aria-label={`Summary for ${period}`}>
      {cards.map((card) => (
        <article key={card.id} className={`card card-${card.id}`}>
          <span className="card-icon">
            <Icon name={card.icon} />
          </span>
          <h2>{card.title}</h2>
          <p className={`figure ${totals[card.id] < 0 ? 'out' : ''}`} data-testid={card.id}>
            {money(totals[card.id])}
          </p>
          <p className="period">{period}</p>
          <Delta
            delta={compare && { now: compare.now[card.id], before: compare.before?.[card.id], label: compare.label }}
            upIsGood={card.upIsGood}
          />
          <Spark values={trend.map((m) => m[card.id])} />
        </article>
      ))}
      {children}
    </section>
  );
}
