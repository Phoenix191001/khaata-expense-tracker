export default function Header({ theme, onToggleTheme }) {
  return (
    <header className="header">
      <div className="wrap header-row">
        <div>
          <p className="brand">Khaata</p>
          <p className="tagline">Your personal expense ledger</p>
        </div>
        <button type="button" className="theme-button" onClick={onToggleTheme}>
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
      </div>
    </header>
  );
}
