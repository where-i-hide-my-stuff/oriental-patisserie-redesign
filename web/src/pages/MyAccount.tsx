import { FormEvent, ReactNode, useState } from 'react';
import { useAccount } from '../useAccount';
import { api } from '../api';
import { EmptyBox } from '../art';
import { Field } from '../Field';
import { useLanguage } from '../language';
import { money } from '../money';
import { hasTotal, orderDay, OrderRow } from '../order';
import { PageTop } from '../PageTop';
import { go, Link } from '../router';
import { SignIn } from '../SignIn';
import { useBusy } from '../useBusy';
import { usePages } from '../usePages';
import { whatsappLink, when } from '../whatsapp';

export function MyAccount({ query }: { query: URLSearchParams }) {
  const { t } = useLanguage();
  const { user, ended, load } = useAccount();

  async function done() {
    await load();
    // Back to the order they came from. Only pages of this website
    const next = query.get('next');
    if (next && /^\/(?!\/)/.test(next)) go(next);
  }

  return (
    <>
      <PageTop heading={t.account.heading} text={user ? undefined : t.account.intro} />
      {user === undefined ? null : user ? (
        <div className="wrap page account">
          {/* Staff would see everyone's orders here. They have the staff page */}
          {user.role === 'CUSTOMER' && <Orders />}
          <Settings />
        </div>
      ) : (
        <div className="wrap page narrow">
          <SignIn notice={ended ? t.account.ended : ''} onDone={done} />
        </div>
      )}
    </>
  );
}

function Orders() {
  const { language, t, explain } = useLanguage();
  const [error, setError] = useState('');
  const { items, hasMore, page, setPage, reload, loading } = usePages<OrderRow>('orders', setError);
  const [busy, once] = useBusy();

  function cancel({ id }: OrderRow) {
    if (!confirm(t.account.cancelAsk(id))) return;
    once(async () => {
      setError('');
      try {
        await api(`orders/${id}/cancel`, 'POST', {});
      } catch (failure) {
        setError((failure as Error).message);
      }
      reload();
    });
  }

  return (
    <section aria-labelledby="orders">
      <h2 id="orders">{t.account.orders}</h2>
      {error && <p role="alert">{explain(error)}</p>}
      {!loading && !items.length && !error && (
        <div className="notice">
          <EmptyBox />
          <p>{t.account.noOrders}</p>
          <Link to="/menu" className="button">
            {t.home.menu}
          </Link>
        </div>
      )}
      <ul className="orders">
        {items.map((order) => (
          <li key={order.id}>
            <h3>{t.account.number(order.id)}</h3>
            <p className={`state ${order.status.toLowerCase()}`}>{t.account.status[order.status]}</p>
            <p>
              {order.lines.map((line) => (
                <span key={line.id ?? line.name} className="line">
                  {line.quantity} × <bdi>{line.name}</bdi>
                </span>
              ))}
            </p>
            <p>
              {order.neededOn && when(orderDay(order), language) + (language === 'ar' ? '، ' : ', ')}
              {order.receive === 'PICKUP' ? t.message.pickup : t.message.delivery}
            </p>
            <p className="price">
              <bdi>{hasTotal(order) ? money(order.totalCents) : t.menu.askPrice}</bdi>
            </p>
            <div className="actions">
              <a className="link" href={whatsappLink(t.message.about(order.id))} target="_blank" rel="noreferrer">
                {t.account.ask}
              </a>
              {order.status === 'NEW' && (
                <button className="link" disabled={busy} onClick={() => cancel(order)}>
                  {t.account.cancel}
                  <span className="hidden">: #{order.id}</span>
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <div className="actions">
        {page > 1 && (
          <button className="button soft" onClick={() => setPage(page - 1)}>
            {t.account.newer}
          </button>
        )}
        {hasMore && (
          <button className="button soft" onClick={() => setPage(page + 1)}>
            {t.account.older}
          </button>
        )}
      </div>
    </section>
  );
}

// Every setting shows what it is now. Its form opens with "Change"
function Settings() {
  const { t, explain } = useLanguage();
  const { user, signOut, load } = useAccount();
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [busy, once] = useBusy();

  const attempt = (work: () => Promise<unknown>, before = '') =>
    once(async () => {
      setError('');
      setDone('');
      try {
        await work();
      } catch (failure) {
        setError(`${before} ${explain((failure as Error).message)}`.trim());
      }
    });

  const save = (path: string, message: string) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    attempt(async () => {
      await api(path, 'POST', body);
      form.reset();
      setDone(message);
    });
  };

  function remove(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    if (!confirm(t.account.removeAsk)) return;
    attempt(async () => {
      await api('auth/delete', 'POST', body);
      // The server now answers "not signed in", and the page follows
      await load().catch(() => location.assign('/'));
    });
  }

  if (!user) return null;
  const password = (name: string) => (
    <Field
      label={t.account.currentPassword}
      name={name}
      type="password"
      autoComplete="current-password"
      dir="ltr"
      required
    />
  );
  return (
    <section aria-labelledby="settings" className="settings">
      <h2 id="settings">{t.account.settings}</h2>
      {user.role !== 'CUSTOMER' && (
        <a className="button" href="/staff">
          {t.account.staff}
        </a>
      )}
      <Setting name={t.account.email} value={user.email}>
        <form onSubmit={save('auth/email', t.account.emailSent)}>
          <Field label={t.account.newEmail} name="newEmail" type="email" autoComplete="email" dir="ltr" required />
          {password('password')}
          <button className="button soft" disabled={busy}>
            {t.account.changeEmail}
          </button>
        </form>
      </Setting>
      <Setting name={t.account.password} value="••••••••">
        <form onSubmit={save('auth/password', t.account.passwordChanged)}>
          {password('currentPassword')}
          <Field
            label={t.account.newPassword}
            hint={t.account.passwordHint}
            name="newPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            dir="ltr"
            required
          />
          <button className="button soft" disabled={busy}>
            {t.account.changePassword}
          </button>
        </form>
      </Setting>
      <p role="status">{done}</p>
      {error && <p role="alert">{error}</p>}
      <button className="button soft" disabled={busy} onClick={() => attempt(signOut, t.account.stillIn)}>
        {t.account.signOut}
      </button>
      <small>{t.account.signOutHint}</small>
      <a className="link" href="/api/v1/auth/export" download="my-data.json">
        {t.account.download}
      </a>
      <details>
        <summary className="link">{t.account.remove}</summary>
        <form onSubmit={remove}>
          <p>{t.account.removeHint}</p>
          {password('password')}
          <button className="button danger" disabled={busy}>
            {t.account.remove}
          </button>
        </form>
      </details>
    </section>
  );
}

function Setting({ name, value, children }: { name: string; value: string; children: ReactNode }) {
  const { t } = useLanguage();
  return (
    <details className="setting">
      <summary>
        <span>
          <span>{name}</span>
          <bdi>{value}</bdi>
        </span>
        <span className="link">{t.account.change}</span>
      </summary>
      {children}
    </details>
  );
}
