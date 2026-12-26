import { FormEvent, useState } from 'react';
import { CakeBox, CakeColor } from '../art';
import { brand } from '../brand';
import { picture } from '../item';
import { useLanguage } from '../language';
import { Logo } from '../Logo';
import { money } from '../money';
import { PageTop } from '../PageTop';
import { Link } from '../router';
import { useMenu } from '../useMenu';
import { CakeOrder, cakeMessage, whatsappLink } from '../whatsapp';

const colors: CakeColor[] = ['raspberry', 'butter', 'pistachio', 'sky', 'cocoa'];

// The date in the visitor's own time zone, as a date field wants it
function dayFromNow(days: number) {
  const day = new Date();
  day.setDate(day.getDate() + days);
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}

export function Order({ query }: { query: URLSearchParams }) {
  const { language, t } = useLanguage();
  // The link from the menu says which cake
  const asked = query.get('cake')?.slice(0, 100);
  const { items, failed } = useMenu(!!asked);
  const item = items?.find(({ name, nameAr }) => asked === name || asked === nameAr);
  const cake = (language === 'ar' && item?.nameAr) || item?.name || asked;
  const photo = item && picture(item);
  // A cake with a price is made as shown. Without one it is made to order: then the drawing, color and flavor matter
  const custom = !asked || !!failed || (!!items && !item?.priceCents);

  const [order, setOrder] = useState<CakeOrder>({
    name: query.get('name')?.slice(0, 40) || '',
    color: 'raspberry',
    receive: 'pickup',
  });
  const set = (change: Partial<CakeOrder>) => setOrder({ ...order, ...change });
  const field = (key: 'name' | 'people' | 'flavor' | 'date' | 'note') => ({
    id: key,
    value: order[key] ?? '',
    onChange: (e: { target: { value: string } }) => set({ [key]: e.target.value }),
  });

  const optional = (label: string) => `${label} (${t.order.optional})`;

  function send(e: FormEvent) {
    e.preventDefault();
    window.open(
      whatsappLink(cakeMessage({ ...order, cake, ...(!custom && { color: undefined, flavor: undefined }) }, language)),
      '_blank',
      'noopener',
    );
  }

  return (
    <>
      <PageTop heading={t.order.heading} text={t.order.intro} />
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
                    <bdi>{money(item.priceCents)}</bdi>
                  </p>
                )}
                <Link to="/menu?group=CAKE">{t.order.change}</Link>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={send}>
          {custom && cake && (
            <p className="picked">
              {t.order.cake}: <strong dir="auto">{cake}</strong>
            </p>
          )}
          <div className="field">
            <label htmlFor="name">{optional(t.order.name)}</label>
            <input {...field('name')} maxLength={40} autoComplete="off" />
          </div>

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
            <div className="field">
              <label htmlFor="people">{t.order.people}</label>
              <input {...field('people')} type="number" inputMode="numeric" min={1} max={1000} step={1} required />
            </div>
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

          <div className="send">
            <button className="button">{t.order.send}</button>
            <p>{t.order.after}</p>
          </div>
          {!brand.whatsapp && <p className="todo-note">{t.order.noNumber}</p>}
        </form>
      </div>
    </>
  );
}
