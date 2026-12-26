import { FormEvent, ReactNode, useRef, useState } from 'react';
import { api } from './api';
import { Line, serverOrder, whatsappOrder } from './basket';
import { brand } from './brand';
import { Item } from './item';
import { useLanguage } from './language';
import { requestId } from './requestId';
import { Link } from './router';
import { hasAccounts, useAccount } from './useAccount';
import { useBasket } from './useBasket';
import { useBusy } from './useBusy';
import { dayFromNow, whatsappLink } from './whatsapp';

type Props = {
  lines: Line[];
  items: Item[] | null;
  // About the whole order. The note about one cake is in its line
  note?: string;
  // The fields in front of the day, and another button at the end
  children?: ReactNode;
  other?: ReactNode;
  onOther?: () => void;
  onWhatsapp?: () => void;
  onPlaced: (id: number) => void;
};

// The end of every order, for one cake and for a full basket: the day, how to get it, and sending it
export function Checkout({ lines, items, note, children, other, onOther, onWhatsapp, onPlaced }: Props) {
  const { language, t } = useLanguage();
  const { user } = useAccount();
  const { delivery, setDelivery } = useBasket();
  const [customer, setCustomer] = useState({ customerName: '', phone: '', address: '' });
  const [error, setError] = useState('');
  const [busy, once] = useBusy();
  // The same order keeps its id, so trying again after a lost reply cannot order twice
  const last = useRef({ order: '', id: '' });
  // Only people with an account can order on the website, and only what is on the menu
  const here = user && items ? serverOrder(lines, items, note, language) : null;

  const about = (key: keyof typeof customer) => ({
    id: key,
    value: customer[key],
    onChange: (e: { target: { value: string } }) => setCustomer({ ...customer, [key]: e.target.value }),
  });

  function send(e: FormEvent) {
    e.preventDefault();
    const button = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value');
    if (button === 'other') return onOther?.();
    if (!here || button === 'whatsapp') {
      const text = whatsappOrder(lines, { ...delivery, note }, items, language);
      window.open(whatsappLink(text), '_blank', 'noopener');
      return onWhatsapp?.();
    }
    const order = {
      ...here,
      paymentMethod: 'CASH',
      receive: delivery.receive === 'pickup' ? 'PICKUP' : 'DELIVERY',
      neededOn: delivery.date,
      customerName: customer.customerName,
      phone: customer.phone,
      ...(delivery.receive === 'delivery' && { address: customer.address }),
    };
    if (last.current.order !== JSON.stringify(order)) last.current = { order: JSON.stringify(order), id: requestId() };
    once(async () => {
      setError('');
      try {
        const saved = await api<{ id: number }>('orders', 'POST', { ...order, requestId: last.current.id });
        onPlaced(saved.id);
        scrollTo(0, 0);
      } catch (failure) {
        const { message } = failure as Error;
        setError(t.account.errors[message] ?? message);
      }
    });
  }

  return (
    <form onSubmit={send}>
      {hasAccounts() && user === null && (
        <p className="picked">
          <Link to={`/account?next=${encodeURIComponent(location.pathname + location.search)}`}>
            {t.order.signInFirst}
          </Link>{' '}
          {t.order.signInWhy}
        </p>
      )}
      {children}

      <div className="field">
        <label htmlFor="date">{t.order.date}</label>
        <input
          id="date"
          type="date"
          value={delivery.date ?? ''}
          onChange={(e) => setDelivery({ date: e.target.value })}
          min={dayFromNow(brand.daysAhead ?? 0)}
          required
          aria-describedby={brand.daysAhead ? 'date-hint' : undefined}
        />
        {brand.daysAhead && <small id="date-hint">{t.order.daysAhead(brand.daysAhead)}</small>}
      </div>

      <fieldset className="choices">
        <legend>{t.order.receive}</legend>
        {(['pickup', 'delivery'] as const).map((receive) => (
          <label key={receive}>
            <input
              type="radio"
              name="receive"
              checked={delivery.receive === receive}
              onChange={() => setDelivery({ receive })}
            />
            <span>{t.order[receive]}</span>
          </label>
        ))}
      </fieldset>

      {here && (
        <>
          <div className="pair">
            <div className="field">
              <label htmlFor="customerName">{t.order.customer}</label>
              <input {...about('customerName')} maxLength={100} autoComplete="name" required />
            </div>
            <div className="field">
              <label htmlFor="phone">{t.order.phone}</label>
              <input
                {...about('phone')}
                type="tel"
                maxLength={20}
                autoComplete="tel"
                dir="ltr"
                aria-describedby="phone-hint"
                required
              />
              <small id="phone-hint">{t.order.phoneHint}</small>
            </div>
          </div>
          {delivery.receive === 'delivery' && (
            <div className="field">
              <label htmlFor="address">{t.order.address}</label>
              <input {...about('address')} maxLength={300} autoComplete="street-address" required />
            </div>
          )}
        </>
      )}

      {error && <p role="alert">{error}</p>}
      <div className="send">
        {here ? (
          <>
            <button className="button" value="here" disabled={busy}>
              {busy ? t.order.placing : t.order.place}
            </button>
            <p>{t.order.placeAfter}</p>
            {other}
            {/* WhatsApp does not need the name, phone and address: the message comes from their own number */}
            <button className="link" value="whatsapp" formNoValidate>
              {t.order.instead}
            </button>
          </>
        ) : (
          <>
            <button className="button" value="whatsapp">
              {t.order.send}
            </button>
            <p>{t.order.after}</p>
            {other}
          </>
        )}
      </div>
      {!brand.whatsapp && <p className="todo-note">{t.order.noNumber}</p>}
    </form>
  );
}
