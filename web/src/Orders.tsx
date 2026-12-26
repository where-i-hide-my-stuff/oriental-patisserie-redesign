import { useState } from 'react';
import { api } from './api';
import { money } from './money';
import { hasTotal, orderDay, OrderRow } from './order';
import { Pages } from './Pages';
import { useBusy } from './useBusy';
import { usePages } from './usePages';
import { chatLink, dayFromNow, when } from './whatsapp';

const states = { NEW: 'New', PAID: 'Paid', CANCELLED: 'Cancelled' };

// The heading above the orders of one day
function dayName(day: string | undefined) {
  if (!day) return 'No day given';
  if (day < dayFromNow(0)) return `Late: ${when(day, 'en')}`;
  if (day === dayFromNow(0)) return `Today, ${when(day, 'en')}`;
  if (day === dayFromNow(1)) return `Tomorrow, ${when(day, 'en')}`;
  return when(day, 'en');
}

export function Orders() {
  const [all, setAll] = useState(false);
  return (
    <>
      <div className="switch" role="group" aria-label="Which orders">
        <button aria-pressed={!all} onClick={() => setAll(false)}>
          To make
        </button>
        <button aria-pressed={all} onClick={() => setAll(true)}>
          All orders
        </button>
      </div>
      <List key={String(all)} all={all} />
    </>
  );
}

function List({ all }: { all: boolean }) {
  const [error, setError] = useState('');
  // The server sorts the orders to make by day, soonest first
  const [path] = useState(() => (all ? 'orders' : `orders?from=${dayFromNow(0)}`));
  const { items, hasMore, page, setPage, reload, loading } = usePages<OrderRow>(path, setError);
  const [busy, once] = useBusy();

  function setStatus(order: OrderRow, status: 'PAID' | 'CANCELLED') {
    const paid = order.status === 'PAID' ? ' It is already paid.' : '';
    const question = status === 'PAID' ? `Mark order #${order.id} as paid?` : `Cancel order #${order.id}?${paid}`;
    if (!confirm(question)) return;
    once(async () => {
      setError('');
      try {
        await api(`orders/${order.id}`, 'PATCH', { status });
      } catch (e) {
        setError((e as Error).message);
      }
      reload();
    });
  }

  // One group per day, in the order the server gave
  const groups: { name: string; orders: OrderRow[] }[] = [];
  for (const order of items) {
    const name = all ? '' : dayName(orderDay(order));
    if (groups.at(-1)?.name === name) groups.at(-1)!.orders.push(order);
    else groups.push({ name, orders: [order] });
  }

  return (
    <>
      {error && <p role="alert">{error}</p>}
      {!loading && !items.length && !error && (
        <p className="empty">{all ? 'No orders yet.' : 'Nothing to make. New orders from the website appear here.'}</p>
      )}
      {groups.map(({ name, orders }) => (
        <section key={name} className="day">
          {name && <h2>{name}</h2>}
          <ul>
            {orders.map((order) => (
              <li key={order.id} className="ticket">
                <div className="what">
                  <h3>
                    {order.lines.map((line, i) => (
                      <span key={line.id ?? i}>
                        {line.quantity} × {line.name}
                      </span>
                    ))}
                  </h3>
                  {order.note && (
                    <p className="note" dir="auto">
                      {order.note}
                    </p>
                  )}
                </div>
                <div className="who">
                  {order.customerName && <strong dir="auto">{order.customerName}</strong>}
                  {order.phone && (
                    <span className="phone">
                      <a href={`tel:${order.phone.replace(/[^\d+]/g, '')}`}>{order.phone}</a>
                      <a
                        href={chatLink(
                          order.phone,
                          `Hello, this is Oriental Pâtisserie about your order #${order.id}.`,
                        )}
                        target="_blank"
                        rel="noreferrer"
                      >
                        WhatsApp
                      </a>
                    </span>
                  )}
                  <span dir="auto">
                    {order.receive === 'PICKUP' ? 'Picks it up' : `Delivery: ${order.address ?? 'address erased'}`}
                  </span>
                </div>
                <div className="state">
                  <span>
                    #{order.id}
                    {all && order.neededOn && `, for ${when(orderDay(order), 'en')}`}
                  </span>
                  <strong>{hasTotal(order) ? money(order.totalCents) : 'Price on request'}</strong>
                  <span className={`badge ${order.status.toLowerCase()}`}>{states[order.status]}</span>
                </div>
                {order.status !== 'CANCELLED' && (
                  <div className="actions">
                    {order.status === 'NEW' && (
                      <button className="button" disabled={busy} onClick={() => setStatus(order, 'PAID')}>
                        Mark paid
                      </button>
                    )}
                    <button className="button quiet" disabled={busy} onClick={() => setStatus(order, 'CANCELLED')}>
                      Cancel order
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Pages {...{ page, hasMore, setPage }} />
    </>
  );
}
