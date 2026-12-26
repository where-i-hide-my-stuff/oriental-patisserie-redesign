import { useState } from 'react';
import { api, User } from './api';
import { Pages } from './Pages';
import { usePages } from './usePages';

type Row = Pick<User, 'email' | 'role'> & { id: number; disabled: boolean };
const roles = { ADMIN: 'Admin', STAFF: 'Staff', CUSTOMER: 'Customer' };

export function Users({ myEmail }: { myEmail: string }) {
  const [error, setError] = useState('');
  const { items: users, hasMore, page, setPage, reload } = usePages<Row>('users', setError);

  async function change(user: Row, changes: Partial<Pick<Row, 'role' | 'disabled'>>, question: string) {
    if (!confirm(question)) return;
    setError('');
    try {
      await api(`users/${user.id}`, 'PATCH', changes);
    } catch (e) {
      setError((e as Error).message);
    }
    reload();
  }

  function changeRole(user: Row, role: Row['role']) {
    change(user, { role }, `Change ${user.email} from ${roles[user.role]} to ${roles[role]}?`);
  }

  function toggle(user: Row) {
    const question = user.disabled ? `Let ${user.email} sign in again?` : `Block ${user.email} and sign them out?`;
    change(user, { disabled: !user.disabled }, question);
  }

  return (
    <>
      <dl className="roles">
        <dt>Admin</dt>
        <dd>Everything, also this page</dd>
        <dt>Staff</dt>
        <dd>Orders, menu and messages</dd>
        <dt>Customer</dt>
        <dd>Only their own orders</dd>
      </dl>
      <p>New staff first make an account on the website. Then change their role here.</p>
      {error && <p role="alert">{error}</p>}
      <ul className="list">
        {users.map((user) => (
          <li key={user.id} className="person">
            <span>
              {user.email}
              {user.disabled && <span className="badge cancelled">Blocked</span>}
            </span>
            {user.email === myEmail ? (
              <span>{roles[user.role]} (you)</span>
            ) : (
              <div className="actions">
                <select
                  aria-label={`Role of ${user.email}`}
                  value={user.role}
                  onChange={(e) => changeRole(user, e.target.value as Row['role'])}
                >
                  {Object.entries(roles).map(([role, name]) => (
                    <option key={role} value={role}>
                      {name}
                    </option>
                  ))}
                </select>
                <button
                  className="button quiet"
                  aria-label={`${user.disabled ? 'Unblock' : 'Block'} ${user.email}`}
                  onClick={() => toggle(user)}
                >
                  {user.disabled ? 'Unblock' : 'Block'}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <Pages {...{ page, hasMore, setPage }} />
    </>
  );
}
