import { CATEGORIES, TYPES, monthName } from '../lib/ledger.js';

export default function FilterBar({ filters, months, onChange, onReset, active }) {
  // A month and a date range are two ways to pick a period, so choosing one clears the other.
  const set = (name) => (event) => {
    const next = { ...filters, [name]: event.target.value };
    if (name === 'month') Object.assign(next, { from: '', to: '' });
    if (name === 'from' || name === 'to') next.month = '';
    onChange(next);
  };
  const backwards = filters.from && filters.to && filters.from > filters.to;

  return (
    <div className="filters" role="search" aria-label="Search and filter entries">
      <label className="grow">
        Search by title
        <input type="search" value={filters.search} onChange={set('search')} placeholder="Type to search" />
      </label>
      <label>
        Category
        <select value={filters.category} onChange={set('category')}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Type
        <select value={filters.type} onChange={set('type')}>
          <option value="">All types</option>
          {TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label>
        Month
        <select value={filters.month} onChange={set('month')}>
          <option value="">All time</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {monthName(m)}
            </option>
          ))}
        </select>
      </label>
      <label>
        From date
        <input type="date" value={filters.from} min="2000-01-01" max="2100-12-31" onChange={set('from')} />
      </label>
      <label>
        To date
        <input type="date" value={filters.to} min="2000-01-01" max="2100-12-31" onChange={set('to')} />
      </label>
      <label>
        Sort
        <select value={filters.sort} onChange={set('sort')}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="highest">Highest amount</option>
          <option value="lowest">Lowest amount</option>
        </select>
      </label>
      {backwards && (
        <p className="field-error grow" role="alert">
          The "From date" is after the "To date".
        </p>
      )}
      {active && (
        <button type="button" className="button clear" onClick={onReset}>
          Clear filters
        </button>
      )}
    </div>
  );
}
