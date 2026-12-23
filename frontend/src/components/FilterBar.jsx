import { CATEGORIES, TYPES, monthName } from '../lib/ledger.js';

export default function FilterBar({ filters, months, onChange, onReset, active }) {
  const set = (name) => (event) => onChange({ ...filters, [name]: event.target.value });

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
        Sort
        <select value={filters.sort} onChange={set('sort')}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="highest">Highest amount</option>
          <option value="lowest">Lowest amount</option>
        </select>
      </label>
      {active && (
        <button type="button" className="button clear" onClick={onReset}>
          Clear filters
        </button>
      )}
    </div>
  );
}
