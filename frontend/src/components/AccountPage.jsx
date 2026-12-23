import { useState } from 'react';
import PasswordInput from './PasswordInput.jsx';
import { api } from '../lib/api.js';

const EMPTY = { current: '', password: '' };

export default function AccountPage({ user, onSession, onLogOut }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const found = {};
    if (!values.current) found.current = 'Enter your current password';
    if (values.password.length < 8) found.password = 'Use at least 8 characters';
    setErrors(found);
    setFailure('');
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      onSession(await api.changePassword(values));
      setValues(EMPTY);
    } catch (error) {
      if (Object.keys(error.errors).length) setErrors(error.errors);
      else setFailure(error.message);
    }
    setBusy(false);
  }

  return (
    <div className="grid-2">
      <section className="panel account-panel" aria-labelledby="account-heading">
        <h2 id="account-heading">{user.username}</h2>
        <p className="muted">
          {user.role === 'admin'
            ? 'You are an admin. You can manage accounts, and you have your own ledger.'
            : 'Your entries, budgets and reminders are visible only to you.'}
        </p>
        <div className="actions">
          {user.role === 'admin' && (
            <a className="button primary" href="#admin">
              Manage accounts
            </a>
          )}
          <button type="button" className="button" onClick={onLogOut}>
            Log out
          </button>
        </div>
      </section>
      <section className="panel" aria-labelledby="password-heading">
        <h2 id="password-heading">Change password</h2>
        <form className="form" onSubmit={submit} noValidate>
          {/* Tells password managers which account this is */}
          <input hidden value={user.username} autoComplete="username" readOnly />
          <PasswordInput
            label="Current password"
            value={values.current}
            onChange={(current) => setValues({ ...values, current })}
            autoComplete="current-password"
            error={errors.current}
          />
          <PasswordInput
            label="New password"
            value={values.password}
            onChange={(password) => setValues({ ...values, password })}
            autoComplete="new-password"
            error={errors.password}
          />
          {failure && (
            <p className="form-error" role="alert">
              {failure}
            </p>
          )}
          <button type="submit" className="button primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save new password'}
          </button>
          <p className="muted">This logs you out on your other devices.</p>
        </form>
      </section>
    </div>
  );
}
