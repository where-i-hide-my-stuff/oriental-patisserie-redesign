import { ReactNode, useCallback, useEffect, useState } from 'react';
import { Account } from './Account';
import { Activity } from './Activity';
import { api, signedOut, User } from './api';
import { brand } from './brand';
import { Items } from './Items';
import { Logo } from './Logo';
import { Messages } from './Messages';
import { Orders } from './Orders';
import { SignIn } from './SignIn';
import { Users } from './Users';

type Tab = { id: string; name: string; show: () => ReactNode };

// The open part is in the address (/staff#menu), so the back button and a reload keep it
function useTab() {
  const [tab, setTab] = useState(() => location.hash.slice(1));
  useEffect(() => {
    const update = () => {
      setTab(location.hash.slice(1));
      scrollTo(0, 0);
    };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return tab;
}

// Sign-in and everything the shop's staff use, in English. Visitors never load this file
export function Staff() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [ended, setEnded] = useState(false);
  const [error, setError] = useState('');
  const asked = useTab();

  const loadUser = useCallback(async () => {
    const next = await api<User>('auth/me');
    // Stay on Account when the other parts open, or the backup codes would be gone before anyone saw them
    if (next.needsTwoFactor) location.hash = 'account';
    setUser(next);
  }, []);

  useEffect(() => {
    document.title = `Staff | ${brand.name}`;
    const end = () => {
      setUser(null);
      setEnded(true);
    };
    window.addEventListener(signedOut, end);
    loadUser()
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => window.removeEventListener(signedOut, end);
  }, [loadUser]);

  async function signOut() {
    setError('');
    try {
      await api('auth/logout', 'POST', {});
      setEnded(false);
      setUser(null);
    } catch (err) {
      setError(`You are still signed in: ${(err as Error).message}`);
    }
  }

  if (loading) return <main className="staff" aria-busy="true" />;

  if (!user)
    return (
      <main className="staff door">
        <Logo label={brand.name} />
        <h1>Staff sign-in</h1>
        <SignIn notice={ended ? 'Your session ended. Sign in again.' : ''} onDone={loadUser} />
        <a href="/">Back to the website</a>
      </main>
    );

  // The server decides what each person may do. This only hides what would be refused
  const role = user.needsTwoFactor ? 'CUSTOMER' : user.role;
  const works = role !== 'CUSTOMER';
  const tabs: Tab[] = [
    ...(works && brand.onlineOrders ? [{ id: 'orders', name: 'Orders', show: () => <Orders /> }] : []),
    ...(works ? [{ id: 'menu', name: 'Menu', show: () => <Items /> }] : []),
    ...(works ? [{ id: 'messages', name: 'Messages', show: () => <Messages /> }] : []),
    ...(role === 'ADMIN' ? [{ id: 'people', name: 'People', show: () => <Users myEmail={user.email} /> }] : []),
    ...(role === 'ADMIN' ? [{ id: 'activity', name: 'Activity', show: () => <Activity /> }] : []),
    {
      id: 'account',
      name: 'Account',
      show: () => <Account email={user.email} twoFactor={user.twoFactor} onTwoFactorChange={loadUser} />,
    },
  ];
  const tab = tabs.find(({ id }) => id === asked) ?? tabs[0];

  return (
    <div className="staff desk">
      <header>
        <a href="/" className="home">
          <Logo label={brand.name} />
          <span>See the website</span>
        </a>
        <nav aria-label="Staff">
          {tabs.map(({ id, name }) => (
            <a key={id} href={`#${id}`} aria-current={id === tab.id ? 'page' : undefined}>
              {name}
            </a>
          ))}
        </nav>
        <div className="me">
          <span>{user.email}</span>
          <button className="button soft" title="This ends the session on all your devices" onClick={signOut}>
            Sign out
          </button>
        </div>
      </header>
      <main>
        {error && <p role="alert">{error}</p>}
        {user.needsTwoFactor && (
          <p className="notice">
            <strong>One step left.</strong> Admins need two-factor login. Turn it on below, then the orders, the menu
            and everything else open.
          </p>
        )}
        {!works && !user.needsTwoFactor && (
          <p className="notice">
            <strong>No staff access yet.</strong> Ask the shop's admin to change your role under People. Your own orders
            are in <a href="/account">your account</a>.
          </p>
        )}
        <h1>{tab.name}</h1>
        {tab.show()}
      </main>
    </div>
  );
}
