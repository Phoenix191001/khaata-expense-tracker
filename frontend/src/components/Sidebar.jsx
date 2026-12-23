import Icon from './Icon.jsx';

export const VIEWS = [
  { id: 'overview', label: 'Overview', icon: 'overview' },
  { id: 'transactions', label: 'Transactions', icon: 'list' },
  { id: 'budgets', label: 'Budgets', icon: 'target' },
  { id: 'reminders', label: 'Reminders', icon: 'bell' },
  { id: 'reports', label: 'Reports', icon: 'report' },
];

export default function Sidebar({ view, due, theme, onToggleTheme, user, onSignIn, onSignOut }) {
  return (
    <header className="sidebar">
      <p className="brand">
        <span className="brand-mark" aria-hidden="true">
          <Icon name="wallet" />
        </span>
        Khaata
      </p>
      <nav aria-label="Main">
        <ul>
          {VIEWS.map((item) => (
            <li key={item.id}>
              <a href={`#${item.id}`} aria-current={view === item.id ? 'page' : undefined}>
                <Icon name={item.icon} />
                {item.label}
                {item.id === 'reminders' && due > 0 && (
                  <span className="badge" title={`${due} due within 7 days`}>
                    {due}
                  </span>
                )}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="account">
        <p className="who">
          <Icon name="user" />
          <span>{user ? user.username : 'Shared demo'}</span>
        </p>
        <button type="button" onClick={user ? onSignOut : onSignIn}>
          {user ? 'Sign out' : 'Sign in'}
        </button>
        <button type="button" onClick={onToggleTheme}>
          <Icon name="theme" size={16} />
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
      </div>
    </header>
  );
}
