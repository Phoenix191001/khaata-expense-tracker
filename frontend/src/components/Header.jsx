export default function Header({ theme, onToggleTheme, user, onSignIn, onSignOut }) {
  return (
    <header className="header">
      <div className="wrap header-row">
        <div>
          <p className="brand">Khaata</p>
          <p className="tagline">Your personal expense ledger</p>
        </div>
        <div className="header-actions">
          {user && <span className="who">Signed in as {user.username}</span>}
          <button type="button" className="theme-button" onClick={user ? onSignOut : onSignIn}>
            {user ? 'Sign out' : 'Sign in'}
          </button>
          <button type="button" className="theme-button" onClick={onToggleTheme}>
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </div>
      </div>
    </header>
  );
}
