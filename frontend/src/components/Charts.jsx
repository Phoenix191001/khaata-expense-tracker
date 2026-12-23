import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { byCategory, byMonth, dailySpend, money, monthName, shortDate } from '../lib/ledger.js';

const short = (value) =>
  value >= 1_000_000 ? `${+(value / 1_000_000).toFixed(1)}M` : value >= 1000 ? `${+(value / 1000).toFixed(1)}k` : String(value);

/** A round number at or above the largest value, so grid lines read cleanly. */
function ceiling(value) {
  if (value <= 0) return 1000;
  const step = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 4, 5, 8, 10].map((n) => n * step).find((n) => n >= value);
}

export function CategoryDonut({ expenses, period, category, onPick }) {
  const categories = byCategory(expenses);
  const total = categories.reduce((sum, c) => sum + c.total, 0);
  let start = 0;
  return (
    <section className="panel donut-panel" aria-labelledby="by-category">
      <h2 id="by-category">Spending by category</h2>
      <p className="muted">{period}</p>
      <div className="donut-row">
        <div className="donut">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="48" className="donut-track" />
            {categories.map((c) => {
              if (!c.total) return null;
              const share = (c.total / total) * 100;
              const offset = start;
              start += share;
              return (
                <circle
                  key={c.category}
                  cx="60"
                  cy="60"
                  r="48"
                  pathLength="100"
                  className={`slice fill-${c.category.toLowerCase()}`}
                  strokeDasharray={`${Math.max(share - 0.8, 0.1)} ${100 - Math.max(share - 0.8, 0.1)}`}
                  strokeDashoffset={-offset}
                >
                  <title>{`${c.category}: ${money(c.total)}`}</title>
                </circle>
              );
            })}
          </svg>
          <p>
            <strong>{money(total)}</strong>
            <span>spent</span>
          </p>
        </div>
        <ul className="bars">
          {categories.map((c) => (
            <li key={c.category}>
              <button type="button" aria-pressed={category === c.category} onClick={() => onPick(c.category)}>
                <span className={`swatch fill-${c.category.toLowerCase()}`} />
                <span>{c.category}</span>
                <span className="value">{money(c.total)}</span>
                <span className="share">{total ? Math.round((c.total / total) * 100) : 0}%</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(420);
  useEffect(() => {
    if (!ref.current) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(200, entry.contentRect.width)));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

/** Running total of spending through one month, with a crosshair and tooltip. */
export function SpendingTrend({ expenses, month }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const days = dailySpend(expenses, month);
  const height = 210;
  const left = 40;
  const top = 12;
  const bottom = height - 24;
  const max = ceiling(days.at(-1)?.total || 0);
  const x = (i) => left + (i / Math.max(1, days.length - 1)) * (width - left - 8);
  const y = (value) => bottom - (value / max) * (bottom - top);
  const line = days.map((d, i) => `${x(i)},${y(d.total)}`).join(' ');
  const point = hover !== null ? days[hover] : null;

  const move = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left - left) / (width - left - 8);
    setHover(Math.min(days.length - 1, Math.max(0, Math.round(ratio * (days.length - 1)))));
  };

  return (
    <section className="panel" aria-labelledby="trend-heading">
      <h2 id="trend-heading">Spending trend</h2>
      <p className="muted">Running total for {monthName(month)}</p>
      <div className="chart" ref={ref}>
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Spending in ${monthName(month)} reached ${money(days.at(-1)?.total || 0)}`}
          onPointerMove={move}
          onPointerLeave={() => setHover(null)}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((step) => (
            <g key={step}>
              <line x1={left} x2={width - 8} y1={y(max * step)} y2={y(max * step)} className="grid" />
              <text x={left - 8} y={y(max * step) + 4} textAnchor="end">
                {short(max * step)}
              </text>
            </g>
          ))}
          {days.map((d, i) =>
            i % 7 === 0 ? (
              <text key={d.date} x={x(i)} y={height - 6} textAnchor={i === 0 ? 'start' : 'middle'}>
                {shortDate(d.date)}
              </text>
            ) : null,
          )}
          <polygon className="area" points={`${x(0)},${bottom} ${line} ${x(days.length - 1)},${bottom}`} />
          <polyline className="line" points={line} />
          {point && (
            <g>
              <line className="crosshair" x1={x(hover)} x2={x(hover)} y1={top} y2={bottom} />
              <circle className="dot" cx={x(hover)} cy={y(point.total)} r="5" />
            </g>
          )}
        </svg>
        {point && (
          <p className="tooltip" style={{ left: Math.min(Math.max(x(hover), 70), width - 70), top: Math.max(y(point.total) - 58, 0) }}>
            <strong>{money(point.total)}</strong>
            {shortDate(point.date)}
          </p>
        )}
      </div>
    </section>
  );
}

export function IncomeExpense({ expenses }) {
  const months = byMonth(expenses);
  const max = ceiling(Math.max(0, ...months.flatMap((m) => [m.income, m.expense])));
  if (months.length === 0) return null;
  return (
    <section className="panel" aria-labelledby="by-month">
      <h2 id="by-month">Income and expense</h2>
      <p className="legend">
        <span className="key col-in" /> Income <span className="key col-out" /> Expense
      </p>
      <div className="months">
        <div className="axis" aria-hidden="true">
          {[1, 0.75, 0.5, 0.25, 0].map((step) => (
            <span key={step}>{short(max * step)}</span>
          ))}
        </div>
        {months.map((m) => (
          <figure key={m.month}>
            <div className="columns" role="img" aria-label={`${monthName(m.month)}: income ${money(m.income)}, expense ${money(m.expense)}`}>
              <i className="col-in" style={{ height: `${(m.income / max) * 100}%` }} />
              <i className="col-out" style={{ height: `${(m.expense / max) * 100}%` }} />
              <p className="tooltip">
                <strong>{monthName(m.month)}</strong>
                In {money(m.income)}
                <br />
                Out {money(m.expense)}
              </p>
            </div>
            <figcaption>{monthName(m.month, 'short')}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

/** Budget progress at a glance; the Budgets page is where limits are edited. */
export function BudgetCards({ expenses, month, budgets }) {
  const spent = byCategory(expenses.filter((e) => e.date.startsWith(month)));
  return (
    <section className="panel" aria-labelledby="budget-overview">
      <div className="panel-head">
        <h2 id="budget-overview">Budget overview, {monthName(month)}</h2>
        <a href="#budgets">Manage budgets</a>
      </div>
      {budgets.length === 0 ? (
        <p className="muted">No budgets yet. Set one on the Budgets page.</p>
      ) : (
        <ul className="budget-cards">
          {spent.map(({ category, total }) => {
            const budget = budgets.find((b) => b.category === category);
            if (!budget) return null;
            const used = Math.round((total / budget.amount) * 100);
            return (
              <li key={category} className={`fill-${category.toLowerCase()}`}>
                <span className="badge-icon">
                  <Icon name={category} />
                </span>
                <h3>{category}</h3>
                <p className="muted">
                  {money(total)} of {money(budget.amount)}
                </p>
                <span className="bar">
                  <i style={{ width: `${Math.min(100, used)}%` }} />
                </span>
                <p className={`used ${used > 100 ? 'out' : ''}`}>{used > 100 ? `Over budget, ${used}%` : `${used}% used`}</p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
