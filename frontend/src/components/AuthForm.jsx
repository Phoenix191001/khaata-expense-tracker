import { useState } from 'react';
import { api } from '../lib/api.js';

/** Sign in, or create an account. Calls onSignedIn with { token, user }. */
export default function AuthForm({ onSignedIn }) {
  const [creating, setCreating] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!username.trim() || !password) return setFailure('Enter a username and password');
    if (creating && password.length < 8) return setFailure('Password must be 8 to 72 characters');
    setBusy(true);
    setFailure('');
    try {
      const call = creating ? api.register : api.signIn;
      onSignedIn(await call({ username: username.trim(), password }));
    } catch (error) {
      setFailure(error.message);
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <p className="muted">
        {creating
          ? 'Your own ledger, budgets and reminders, seen only by you. There is no password reset.'
          : 'Sign in to see your own records. Without an account you are using the shared demo.'}
      </p>
      <label>
        Username
        <input value={username} onChange={(e) => setUsername(e.target.value)} maxLength={30} autoComplete="username" />
      </label>
      <label>
        Password
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          maxLength={72}
          autoComplete={creating ? 'new-password' : 'current-password'}
        />
      </label>
      {failure && (
        <p className="form-error" role="alert">
          {failure}
        </p>
      )}
      <div className="actions">
        <button type="submit" className="button primary" disabled={busy}>
          {busy ? 'Please wait…' : creating ? 'Create account' : 'Sign in'}
        </button>
      </div>
      <button type="button" className="link-button" onClick={() => { setCreating(!creating); setFailure(''); }}>
        {creating ? 'I already have an account' : 'Create a new account'}
      </button>
    </form>
  );
}
