import { useId, useState } from 'react';
import { CATEGORIES, TYPES, todayISO, validate } from '../lib/ledger.js';

const blank = () => ({ title: '', amount: '', category: 'Food', date: todayISO(), type: 'Expense' });
const fromExpense = (e) => ({
  title: e.title,
  amount: String(e.amount),
  category: e.category,
  date: e.date,
  type: e.type,
});

/** Used for both adding (no `expense`) and editing (pre-filled with `expense`). */
export default function ExpenseForm({ expense, onSubmit, onCancel, submitLabel, dateLabel = 'Date' }) {
  const [form, setForm] = useState(() => (expense ? fromExpense(expense) : blank()));
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [saving, setSaving] = useState(false);
  const id = useId();

  const set = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    const found = validate(form);
    setErrors(found);
    setFailure('');
    const first = Object.keys(found)[0];
    if (first) {
      event.target.elements.namedItem(first)?.focus?.();
      return;
    }
    setSaving(true);
    try {
      await onSubmit({ ...form, title: form.title.trim(), amount: Number(form.amount) });
      // Keep type, category and date so several entries can be added in a row.
      if (!expense) setForm((current) => ({ ...current, title: '', amount: '' }));
    } catch (error) {
      setErrors(error.errors || {});
      setFailure(error.message);
    } finally {
      setSaving(false);
    }
  }

  const field = (name) => ({
    id: `${id}-${name}`,
    name,
    value: form[name],
    onChange: set(name),
    'aria-required': true,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${id}-${name}-error` : undefined,
  });
  const problem = (name) =>
    errors[name] && (
      <p className="field-error" id={`${id}-${name}-error`}>
        {errors[name]}
      </p>
    );

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <p className="muted">Fields marked * are required.</p>
      <fieldset className="segmented">
        <legend>Type *</legend>
        {TYPES.map((type) => (
          <label key={type} className={form.type === type ? `on ${type.toLowerCase()}` : ''}>
            <input type="radio" name="type" value={type} checked={form.type === type} onChange={set('type')} />
            {type}
          </label>
        ))}
      </fieldset>

      <div>
        <label htmlFor={`${id}-title`}>Title *</label>
        <input {...field('title')} maxLength={100} placeholder="e.g. Hostel rent" autoComplete="off" />
        {problem('title')}
      </div>

      <div className="pair">
        <div>
          <label htmlFor={`${id}-amount`}>Amount (Rs) *</label>
          <input {...field('amount')} inputMode="decimal" placeholder="0" autoComplete="off" />
          {problem('amount')}
        </div>
        <div>
          <label htmlFor={`${id}-category`}>Category *</label>
          <select {...field('category')}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          {problem('category')}
        </div>
      </div>

      <div>
        <label htmlFor={`${id}-date`}>{dateLabel} *</label>
        <input {...field('date')} type="date" min="2000-01-01" max="2100-12-31" />
        {problem('date')}
      </div>

      {failure && (
        <p className="form-error" role="alert">
          {failure}
        </p>
      )}

      <div className="actions">
        <button type="submit" className="button primary" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
