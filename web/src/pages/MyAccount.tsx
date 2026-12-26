import { FormEvent, useState } from 'react';
import { useAccount } from '../useAccount';
import { api } from '../api';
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
  const { language, t } = useLanguage();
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
        const { message } = failure as Error;
        setError(t.account.errors[message] ?? message);
      }
      reload();
    });
  }

  return (
    <section aria-labelledby="orders">
      <h2 id="orders">{t.account.orders}</h2>
      {error && <p role="alert">{error}</p>}
      {!loading && !items.length && !error && (
        <div className="notice">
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

function Settings() {
  const { t } = useLanguage();
  const { user, signOut, load } = useAccount();
  const [error, setError] = useState('');
  const [changed, setChanged] = useState(false);
  const [busy, once] = useBusy();

  const attempt = (work: () => Promise<unknown>, before = '') =>
    once(async () => {
      setError('');
      setChanged(false);
      try {
        await work();
      } catch (failure) {
        const { message } = failure as Error;
        setError(`${before} ${t.account.errors[message] ?? message}`.trim());
      }
    });

  function changePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    attempt(async () => {
      await api('auth/password', 'POST', body);
      form.reset();
      setChanged(true);
    });
  }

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
  return (
    <aside>
      <p dir="ltr" className="who">
        {user.email}
      </p>
      {user.role !== 'CUSTOMER' && (
        <a className="button" href="/staff">
          {t.account.staff}
        </a>
      )}
      <button className="button soft" disabled={busy} onClick={() => attempt(signOut, t.account.stillIn)}>
        {t.account.signOut}
      </button>
      <small>{t.account.signOutHint}</small>
      {error && <p role="alert">{error}</p>}
      <details>
        <summary>{t.account.settings}</summary>
        <form onSubmit={changePassword}>
          <Field
            label={t.account.currentPassword}
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            dir="ltr"
            required
          />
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
          <p role="status">{changed && t.account.passwordChanged}</p>
        </form>
        <a className="link" href="/api/v1/auth/export" download="my-data.json">
          {t.account.download}
        </a>
        <form onSubmit={remove}>
          <Field
            label={t.account.password}
            hint={t.account.removeHint}
            name="password"
            type="password"
            autoComplete="current-password"
            dir="ltr"
            required
          />
          <button className="button danger" disabled={busy}>
            {t.account.remove}
          </button>
        </form>
      </details>
    </aside>
  );
}
