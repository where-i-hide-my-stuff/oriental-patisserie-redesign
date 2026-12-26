import { FormEvent, useEffect, useState } from 'react';
import { api, signedOut, User } from './api';
import { useBusy } from './useBusy';
import { Items } from './Items';
import { EmailLink } from './EmailLink';
import { Password } from './Password';
import { Account } from './Account';
import { Users } from './Users';
import { Orders } from './Orders';
import { Messages } from './Messages';
import { brand } from './brand';

// Sign-in and everything the shop's staff use. Visitors never load this file
export function Staff() {
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  // Links sent by email look like /#verify=... or /#reset=...
  const [link, setLink] = useState(() => location.hash.match(/^#(verify|reset|email)=([\w-]+)$/));

  const [busy, once] = useBusy();
  const loadUser = () => api<User>('auth/me').then(setUser);

  useEffect(() => {
    document.title = `Staff | ${brand.name}`;
  }, []);

  useEffect(() => {
    const show = () => {
      setUser(null);
      setNotice('Your session ended. Sign in again.');
    };
    window.addEventListener(signedOut, show);
    return () => window.removeEventListener(signedOut, show);
  }, []);

  useEffect(() => {
    api<User>('auth/me')
      .then(setUser)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const action = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value');
    const body = Object.fromEntries(new FormData(e.currentTarget));
    once(async () => {
      setError('');
      setNotice('');
      try {
        if (action === 'register') {
          await api('auth/register', 'POST', body);
          setNotice('Check your email to finish creating your account.');
        } else {
          await api('auth/login', 'POST', body);
          await loadUser();
        }
      } catch (err) {
        setError((err as Error).message);
      }
    });
  }

  async function logout() {
    setError('');
    try {
      await api('auth/logout', 'POST', {});
      setUser(null);
    } catch (err) {
      setError(`You are still signed in: ${(err as Error).message}`);
    }
  }

  async function forgot(email: string) {
    setError('');
    setNotice('');
    if (!email) return setError('Type your email first');
    try {
      await api('auth/forgot', 'POST', { email });
      setNotice('If that account exists, we sent a link to it.');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function closeLink(message: string) {
    history.replaceState(null, '', '/staff');
    setLink(null);
    setUser(null);
    setNotice(message);
  }

  if (loading) return <main className="staff">Loading...</main>;

  if (link) return <EmailLink type={link[1] as 'verify' | 'reset' | 'email'} token={link[2]} onDone={closeLink} />;

  if (user) {
    const role = user.needsTwoFactor ? 'CUSTOMER' : user.role;
    return (
      <main className="staff">
        <h1>{brand.name}</h1>
        <p>
          {user.email} ({user.role})
        </p>
        <p>
          <a href="/">See the website</a>
        </p>
        <button onClick={logout}>Sign out on all devices</button>
        {error && <p role="alert">{error}</p>}
        {user.needsTwoFactor && (
          <p>
            Admin features are locked until you <a href="#two-factor">turn on two-factor login</a>.
          </p>
        )}
        {role === 'CUSTOMER' && !user.needsTwoFactor && !brand.onlineOrders && (
          <p>This account has no staff access yet. Ask the shop's admin to change your role.</p>
        )}
        {role !== 'CUSTOMER' && (
          <>
            <Items />
            <Messages />
          </>
        )}
        {/* The key reloads the list when the role changes */}
        {brand.onlineOrders && <Orders key={`orders-${role}`} isStaff={role !== 'CUSTOMER'} />}
        {role === 'ADMIN' && <Users myEmail={user.email} />}
        <h2>Account settings</h2>
        <Password />
        <Account twoFactor={user.twoFactor} onTwoFactorChange={loadUser} />
      </main>
    );
  }

  return (
    <main className="staff">
      <h1>{brand.name}</h1>
      <h2>Staff sign-in</h2>
      <form onSubmit={submit}>
        <input name="email" type="email" aria-label="Email" placeholder="Email" required />
        <input
          name="password"
          type="password"
          aria-label="Password (8+ characters)"
          placeholder="Password (8+ characters)"
          minLength={8}
          required
        />
        <input name="code" aria-label="2FA code" placeholder="2FA code (only if turned on)" />
        <button value="login" disabled={busy}>
          Sign in
        </button>
        <button value="register" disabled={busy}>
          Create account
        </button>
        <button type="button" onClick={(e) => forgot(String(new FormData(e.currentTarget.form!).get('email')))}>
          Forgot password
        </button>
      </form>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      <p>
        <a href="/">Back to the website</a>
      </p>
    </main>
  );
}
