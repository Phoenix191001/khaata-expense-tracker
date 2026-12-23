import Icon from './Icon.jsx';

export const VIEWS = [
  { id: 'overview', label: 'Overview', icon: 'overview' },
  { id: 'transactions', label: 'Transactions', icon: 'list' },
  { id: 'budgets', label: 'Budgets', icon: 'target' },
  { id: 'reminders', label: 'Reminders', icon: 'calendar' },
  { id: 'reports', label: 'Reports', icon: 'report' },
];

const ADMIN = { id: 'admin', label: 'Admin', icon: 'shield' };

/** Slim icon rail. Names appear on hover and focus, and always on small screens. */
export default function Sidebar({ view, admin }) {
  return (
    <aside className="sidebar">
      <span className="brand-mark" aria-hidden="true">
        <Icon name="logo" size={28} />
      </span>
      <nav aria-label="Main">
        <ul>
          {(admin ? [...VIEWS, ADMIN] : VIEWS).map((item) => (
            <li key={item.id} className={`nav-${item.id}`}>
              <a href={`#${item.id}`} aria-current={view === item.id ? 'page' : undefined}>
                <Icon name={item.icon} size={24} />
                <span className="nav-label">{item.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
