import { useState } from 'react';
import { money, monthName, monthReport } from '../lib/ledger.js';

export default function MonthlyReport({ expenses, budgets, months, initial, onDownload }) {
  const [month, setMonth] = useState(initial);
  const report = monthReport(expenses, month);
  const change = Math.round((report.expense - report.previousExpense) * 100) / 100;

  return (
    <div className="panel report">
      <label>
        Report month
        <select value={month} onChange={(e) => setMonth(e.target.value)}>
          {months.map((m) => (
            <option key={m} value={m}>
              {monthName(m)}
            </option>
          ))}
        </select>
      </label>
      <h3>{monthName(month)}</h3>
      <dl>
        <dt>Total income</dt>
        <dd className="in">{money(report.income)}</dd>
        <dt>Total expense</dt>
        <dd className="out">{money(report.expense)}</dd>
        <dt>Balance</dt>
        <dd>{money(report.balance)}</dd>
        <dt>Entries</dt>
        <dd>{report.count}</dd>
        <dt>Largest expense</dt>
        <dd>{report.largest ? `${report.largest.title}, ${money(report.largest.amount)}` : 'None'}</dd>
        <dt>Spending against {monthName(report.previous)}</dt>
        <dd>
          {report.previousExpense === 0
            ? 'No spending to compare'
            : change === 0
              ? 'The same'
              : `${money(Math.abs(change))} ${change > 0 ? 'more' : 'less'}`}
        </dd>
      </dl>
      <table>
        <thead>
          <tr>
            <th>Category</th>
            <th>Spent</th>
            <th>Share</th>
            <th>Budget</th>
          </tr>
        </thead>
        <tbody>
          {report.categories.map((c) => {
            const budget = budgets.find((b) => b.category === c.category);
            return (
              <tr key={c.category}>
                <td>{c.category}</td>
                <td>{money(c.total)}</td>
                <td>{report.expense ? Math.round((c.total / report.expense) * 100) : 0}%</td>
                <td>{budget ? money(budget.amount) : 'Not set'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="actions">
        <button type="button" className="button primary" onClick={() => onDownload(report)}>
          Download CSV
        </button>
        <button type="button" className="button" onClick={() => window.print()}>
          Print
        </button>
      </div>
    </div>
  );
}
