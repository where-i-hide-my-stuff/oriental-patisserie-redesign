import { FormEvent, useRef, useState } from 'react';
import { hasAccounts, useAccount } from '../useAccount';
import { api } from '../api';
import { CakeBox, CakeColor } from '../art';
import { brand } from '../brand';
import { picture } from '../item';
import { useLanguage } from '../language';
import { Logo } from '../Logo';
import { money } from '../money';
import { PageTop } from '../PageTop';
import { requestId } from '../requestId';
import { Link } from '../router';
import { useBusy } from '../useBusy';
import { useMenu } from '../useMenu';
import { CakeOrder, cakeMessage, dayFromNow, orderLines, whatsappLink } from '../whatsapp';

const colors: CakeColor[] = ['raspberry', 'butter', 'pistachio', 'sky', 'cocoa'];

export function Order({ query }: { query: URLSearchParams }) {
  const { language, t } = useLanguage();
  const { user } = useAccount();
  // The link from the menu says which cake, or what else
  const asked = query.get('cake')?.slice(0, 100);
  const { items, failed } = useMenu(!!asked || !!user);
  const item = items?.find(({ name, nameAr }) => asked === name || asked === nameAr);
  const cake = (language === 'ar' && item?.nameAr) || item?.name || asked;
  const photo = item && picture(item);
  const isCake = !item || item.category === 'CAKE';
  // A cake with a price is made as shown. Without one it is made to order: then the drawing, color and flavor matter
  const custom = isCake && (!asked || !!failed || (!!items && !item?.priceCents));
  // What the order on the website is for. Nothing picked: the "own cake" of the menu, if there is one
  const ordered = item ?? (asked ? undefined : items?.find((one) => one.category === 'CAKE' && !one.priceCents));
  const orderHere = !!user && !!ordered;

  const [order, setOrder] = useState<CakeOrder>({
    name: query.get('name')?.slice(0, 40) || '',
    color: 'raspberry',
    receive: 'pickup',
    quantity: '1',
  });
  const [customer, setCustomer] = useState({ customerName: '', phone: '', address: '' });
  const [placed, setPlaced] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [busy, once] = useBusy();
  // Kept until something changes, so trying again after a lost reply cannot order twice
  const nextId = useRef(requestId());

  const set = (change: Partial<CakeOrder>) => setOrder({ ...order, ...change });
  const field = (key: 'name' | 'people' | 'flavor' | 'date' | 'note' | 'quantity') => ({
    id: key,
    value: order[key] ?? '',
    onChange: (e: { target: { value: string } }) => set({ [key]: e.target.value }),
  });
  const about = (key: keyof typeof customer) => ({
    id: key,
    value: customer[key],
    onChange: (e: { target: { value: string } }) => setCustomer({ ...customer, [key]: e.target.value }),
  });
  const optional = (label: string) => `${label} (${t.order.optional})`;

  // Only what belongs to the picked item
  const wanted: CakeOrder = {
    ...order,
    cake,
    ...(!custom && { color: undefined, flavor: undefined }),
    ...(isCake ? { quantity: undefined } : { name: undefined, people: undefined }),
  };
  const openWhatsapp = () => window.open(whatsappLink(cakeMessage(wanted, language)), '_blank', 'noopener');

  function send(e: FormEvent) {
    e.preventDefault();
    const button = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value');
    if (!orderHere || button === 'whatsapp') return openWhatsapp();
    once(async () => {
      setError('');
      try {
        const saved = await api<{ id: number }>('orders', 'POST', {
          requestId: nextId.current,
          lines: [{ itemId: ordered.id, quantity: isCake ? 1 : Number(order.quantity) }],
          paymentMethod: 'CASH',
          receive: order.receive === 'pickup' ? 'PICKUP' : 'DELIVERY',
          neededOn: order.date,
          customerName: customer.customerName,
          phone: customer.phone,
          ...(order.receive === 'delivery' && { address: customer.address }),
          // The rest has its own fields above
          note: orderLines(
            { ...wanted, cake: undefined, quantity: undefined, date: undefined, receive: undefined },
            language,
          ),
        });
        setPlaced(saved.id);
        scrollTo(0, 0);
      } catch (failure) {
        const { message } = failure as Error;
        setError(t.account.errors[message] ?? message);
      }
    });
  }

  if (placed)
    return (
      <>
        <PageTop heading={t.order.placed(placed)} text={t.order.placedText} />
        <div className="wrap page" role="status">
          <div className="actions">
            <a
              className="button"
              href={whatsappLink(`${t.message.orderNumber(placed)}\n${orderLines(wanted, language)}`)}
              target="_blank"
              rel="noreferrer"
            >
              {t.order.tell}
            </a>
            <Link to="/account" className="button soft">
              {t.order.see}
            </Link>
          </div>
        </div>
      </>
    );

  return (
    <>
      <PageTop
        heading={isCake ? t.order.heading : (cake ?? t.order.heading)}
        text={orderHere ? t.order.introAccount : t.order.intro}
      />
      <div className="wrap page order">
        <div className="order-cake">
          {custom ? (
            <>
              <CakeBox name={order.name ?? ''} color={order.color} label={`${t.order.name}: ${order.name || '-'}`} />
              <p>{t.order.drawing}</p>
            </>
          ) : (
            <div className="chosen">
              <div className="item-picture">
                {photo ? <img src={photo} alt="" width="800" height="800" /> : <Logo />}
              </div>
              <div>
                <h2 dir="auto">{cake}</h2>
                {item && (
                  <p className="price">
                    <bdi>{item.priceCents ? money(item.priceCents) : t.menu.askPrice}</bdi>
                  </p>
                )}
                <Link to={isCake ? '/menu?group=CAKE' : '/menu'}>{isCake ? t.order.change : t.order.changeItem}</Link>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={send} onChange={() => (nextId.current = requestId())}>
          {hasAccounts() && user === null && (
            <p className="picked">
              <Link to={`/account?next=${encodeURIComponent(location.pathname + location.search)}`}>
                {t.order.signInFirst}
              </Link>{' '}
              {t.order.signInWhy}
            </p>
          )}
          {custom && cake && (
            <p className="picked">
              {t.order.cake}: <strong dir="auto">{cake}</strong>
            </p>
          )}
          {isCake && (
            <div className="field">
              <label htmlFor="name">{optional(t.order.name)}</label>
              <input {...field('name')} maxLength={40} autoComplete="off" />
            </div>
          )}

          {custom && (
            <fieldset className="choices swatches">
              <legend>{t.order.color}</legend>
              {colors.map((color) => (
                <label key={color}>
                  <input type="radio" name="color" checked={order.color === color} onChange={() => set({ color })} />
                  <span>
                    <i className={`dot cake-${color}`} />
                    {t.order.colors[color]}
                  </span>
                </label>
              ))}
            </fieldset>
          )}

          <div className="pair">
            {isCake ? (
              <div className="field">
                <label htmlFor="people">{t.order.people}</label>
                <input {...field('people')} type="number" inputMode="numeric" min={1} max={1000} step={1} required />
              </div>
            ) : (
              <div className="field">
                <label htmlFor="quantity">{t.order.quantity}</label>
                <input {...field('quantity')} type="number" inputMode="numeric" min={1} max={1000} step={1} required />
              </div>
            )}
            <div className="field">
              <label htmlFor="date">{t.order.date}</label>
              <input
                {...field('date')}
                type="date"
                min={dayFromNow(brand.daysAhead ?? 0)}
                required
                aria-describedby={brand.daysAhead ? 'date-hint' : undefined}
              />
              {brand.daysAhead && <small id="date-hint">{t.order.daysAhead(brand.daysAhead)}</small>}
            </div>
          </div>

          <fieldset className="choices">
            <legend>{t.order.receive}</legend>
            {(['pickup', 'delivery'] as const).map((receive) => (
              <label key={receive}>
                <input
                  type="radio"
                  name="receive"
                  checked={order.receive === receive}
                  onChange={() => set({ receive })}
                />
                <span>{t.order[receive]}</span>
              </label>
            ))}
          </fieldset>

          {custom && (
            <div className="field">
              <label htmlFor="flavor">{optional(t.order.flavor)}</label>
              <input {...field('flavor')} maxLength={60} />
            </div>
          )}
          <div className="field">
            <label htmlFor="note">{optional(t.order.note)}</label>
            <textarea {...field('note')} rows={3} maxLength={400} aria-describedby="note-hint" />
            <small id="note-hint">{t.order.noteHint}</small>
          </div>

          {orderHere && (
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
              {order.receive === 'delivery' && (
                <div className="field">
                  <label htmlFor="address">{t.order.address}</label>
                  <input {...about('address')} maxLength={300} autoComplete="street-address" required />
                </div>
              )}
            </>
          )}

          {error && <p role="alert">{error}</p>}
          <div className="send">
            {orderHere ? (
              <>
                <button className="button" value="here" disabled={busy}>
                  {busy ? t.order.placing : t.order.place}
                </button>
                <p>{t.order.placeAfter}</p>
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
              </>
            )}
          </div>
          {!brand.whatsapp && <p className="todo-note">{t.order.noNumber}</p>}
        </form>
      </div>
    </>
  );
}
