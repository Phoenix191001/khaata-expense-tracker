import { useState } from 'react';
import Icon from './Icon.jsx';
import PasswordInput from './PasswordInput.jsx';
import Waves from './Waves.jsx';
import { api } from '../lib/api.js';

/** One page for everyone: users and admins log in here, new people sign up, guests skip it. */
export default function AuthPage({ creating, onLoggedIn }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const found = {};
    if (!username.trim()) found.username = 'Enter your username';
    else if (creating && !/^[a-z0-9_.-]{3,30}$/i.test(username.trim())) {
      found.username = 'Use 3 to 30 letters, numbers, dots, dashes or underscores';
    }
    if (!password) found.password = 'Enter your password';
    else if (creating && password.length < 8) found.password = 'Use at least 8 characters';
    setErrors(found);
    setFailure('');
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const call = creating ? api.register : api.logIn;
      onLoggedIn(await call({ username: username.trim(), password }));
    } catch (error) {
      setFailure(error.message);
      setBusy(false);
    }
  }

  const tab = (href, label, current) => (
    <a href={href} aria-current={current ? 'page' : undefined} onClick={() => { setErrors({}); setFailure(''); }}>
      {label}
    </a>
  );

  return (
    <div className="auth-page">
      <section className="auth-side" aria-label="About Khaata">
        <Waves />
        <p className="brand">
          <Icon name="logo" size={28} />
          Khaata
        </p>
        <p className="auth-pitch">Know where your money goes.</p>
        <p>Record income and spending, set monthly budgets and see your balance.</p>
      </section>
      <main className="auth-main">
        <nav className="auth-tabs" aria-label="Account">
          {tab('#login', 'Log in', !creating)}
          {tab('#signup', 'Sign up', creating)}
        </nav>
        <h1>{creating ? 'Create your account' : 'Welcome back'}</h1>
        <p className="lead">
          {creating ? 'Get a ledger that only you can see.' : 'Users and admins both log in here.'}
        </p>
        <form className="form" onSubmit={submit} noValidate>
          <div>
            <label>
              Username
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={30}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(errors.username)}
              />
            </label>
            {errors.username && <p className="field-error">{errors.username}</p>}
          </div>
          <PasswordInput
            label="Password"
            value={password}
            onChange={setPassword}
            autoComplete={creating ? 'new-password' : 'current-password'}
            error={errors.password}
          />
          {creating && (
            <p className="muted">At least 8 characters. Keep it safe, because a forgotten password cannot be reset.</p>
          )}
          {failure && (
            <p className="form-error" role="alert">
              {failure}
            </p>
          )}
          <button type="submit" className="button primary" disabled={busy}>
            {busy ? 'Please wait…' : creating ? 'Create account' : 'Log in'}
          </button>
        </form>
        <div className="auth-guest">
          <a className="button" href="#overview">
            Continue as guest
          </a>
          <p className="muted">Guests use the shared demo. No account needed.</p>
        </div>
      </main>
    </div>
  );
}
