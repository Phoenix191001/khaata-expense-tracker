import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from './ConfirmDialog.jsx';
import Icon from './Icon.jsx';
import { ErrorMessage, Loading } from './Status.jsx';
import { api } from '../lib/api.js';
import { shortDate } from '../lib/ledger.js';

const count = (number, one, many) => `${number} ${number === 1 ? one : many}`;
const roleAction = (account) => (account.role === 'admin' ? 'Remove admin' : 'Make admin');

/** Accounts only: the server never sends an admin other people's entries. */
export default function AdminPage({ user, onMessage }) {
  const [accounts, setAccounts] = useState(null);
  const [failure, setFailure] = useState('');
  const [asking, setAsking] = useState(null); // { account, action: 'role' or 'delete' }

  const load = useCallback(async () => {
    setFailure('');
    setAccounts(null);
    try {
      setAccounts(await api.accounts());
    } catch (error) {
      setFailure(error.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function changeRole() {
    const { account } = asking;
    const { role } = await api.setRole(account.id, account.role === 'admin' ? 'user' : 'admin');
    setAccounts((list) => list.map((a) => (a.id === account.id ? { ...a, role } : a)));
    onMessage(role === 'admin' ? `${account.username} is now an admin` : `${account.username} is now a normal user`);
    setAsking(null);
  }

  async function remove() {
    const { account } = asking;
    await api.removeAccount(account.id);
    setAccounts((list) => list.filter((a) => a.id !== account.id));
    onMessage('Account deleted');
    setAsking(null);
  }

  if (failure) return <ErrorMessage title="The accounts could not be loaded" message={failure} onRetry={load} />;
  if (!accounts) return <Loading />;

  const admins = accounts.filter((a) => a.role === 'admin').length;
  const name = asking?.account.username;
  return (
    <section className="panel" aria-labelledby="accounts-heading">
      <div className="panel-head">
        <h2 id="accounts-heading">Accounts</h2>
        <p className="muted">
          {count(accounts.length, 'account', 'accounts')}, {count(admins, 'admin', 'admins')}
        </p>
      </div>
      <p className="muted">You can see how many entries people have, but not what is in them.</p>
      <ul className="ledger accounts">
        {accounts.map((account) => (
          <li className="entry" key={account.id}>
            <span className="badge-icon fill-income">
              <Icon name={account.role === 'admin' ? 'shield' : 'user'} />
            </span>
            <div className="entry-main">
              <p className="entry-title">{account.username}</p>
              <p className="muted">
                Joined {shortDate(account.created_at.slice(0, 10))} {account.created_at.slice(0, 4)}, {count(account.entries, 'entry', 'entries')}
              </p>
            </div>
            <span className="chip fill-income">{account.role === 'admin' ? 'Admin' : 'User'}</span>
            {account.id === user.id ? (
              <p className="muted you">This is you</p>
            ) : (
              <div className="entry-actions">
                <button
                  type="button"
                  onClick={() => setAsking({ account, action: 'role' })}
                  aria-label={`${roleAction(account)}: ${account.username}`}
                >
                  {roleAction(account)}
                </button>
                <button
                  type="button"
                  className="delete"
                  onClick={() => setAsking({ account, action: 'delete' })}
                  aria-label={`Delete: ${account.username}`}
                >
                  Delete
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {asking?.action === 'delete' && (
        <ConfirmDialog
          title="Delete this account?"
          confirmLabel="Delete account"
          onConfirm={remove}
          onClose={() => setAsking(null)}
        >
          <strong>{name}</strong> and all their entries, budgets and reminders will be deleted. This cannot be undone.
        </ConfirmDialog>
      )}
      {asking?.action === 'role' && (
        <ConfirmDialog
          title={`${roleAction(asking.account)}?`}
          confirmLabel={roleAction(asking.account)}
          cancelLabel="Cancel"
          onConfirm={changeRole}
          onClose={() => setAsking(null)}
        >
          {asking.account.role === 'admin' ? (
            <>
              <strong>{name}</strong> will no longer be able to manage accounts.
            </>
          ) : (
            <>
              <strong>{name}</strong> will be able to manage and delete every account, including yours.
            </>
          )}
        </ConfirmDialog>
      )}
    </section>
  );
}
