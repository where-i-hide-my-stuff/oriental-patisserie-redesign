import { FormEvent, useState } from 'react';
import { CakeBox, CakeColor } from '../art';
import { basketText, CakeDetails, Line, maxCakes, needsForm } from '../basket';
import { Checkout } from '../Checkout';
import { picture } from '../item';
import { useLanguage } from '../language';
import { Logo } from '../Logo';
import { money } from '../money';
import { PageTop } from '../PageTop';
import { Placed } from '../Placed';
import { requestId } from '../requestId';
import { go, Link } from '../router';
import { useAccount } from '../useAccount';
import { useBasket } from '../useBasket';
import { useMenu } from '../useMenu';

const colors: CakeColor[] = ['raspberry', 'butter', 'pistachio', 'sky', 'cocoa'];

// One cake with its details: ordered right away, or put into the basket with other things
export function Order({ query }: { query: URLSearchParams }) {
  const { language, t } = useLanguage();
  const { user } = useAccount();
  const basket = useBasket();
  // From the basket, to change a cake that is already in it
  const [old] = useState(() => basket.lines.find(({ id, cake }) => cake && id === query.get('edit')));
  // The link from the menu says which cake
  const asked = (old ? old.name : query.get('cake')?.slice(0, 100)) || undefined;
  const { items, failed } = useMenu(!!asked || !!user);
  const item = items?.find((one) => needsForm(one) && (asked === one.name || asked === one.nameAr));
  const name = (language === 'ar' && item?.nameAr) || item?.name || asked;
  const photo = item && picture(item);
  // A cake with a price is made as shown. Without one it is made to order: then the drawing, color and flavor matter
  const custom = !asked || !!failed || (!!items && !item?.priceCents);

  const [cake, setCake] = useState<CakeDetails>({
    color: 'raspberry',
    ...(old ? old.cake : { name: query.get('name')?.slice(0, 40) || '' }),
  });
  const [id] = useState(() => old?.id ?? requestId());
  const [placed, setPlaced] = useState<{ id: number; text: string } | null>(null);

  const field = (key: 'name' | 'people' | 'flavor' | 'note') => ({
    id: key,
    value: cake[key] ?? '',
    onChange: (e: { target: { value: string } }) => setCake({ ...cake, [key]: e.target.value }),
  });
  const optional = (label: string) => `${label} (${t.order.optional})`;

  const line: Line = {
    id,
    item: item?.id,
    name: item?.name ?? asked ?? '',
    quantity: 1,
    priceCents: item?.priceCents,
    // Only what belongs to the picked cake
    cake: { ...cake, ...(!custom && { color: undefined, flavor: undefined }) },
  };
  const full = !old && basket.lines.filter((other) => other.cake).length >= maxCakes;

  function toBasket(e?: FormEvent) {
    e?.preventDefault();
    if (full) return;
    basket.put(line);
    go('/basket');
  }

  if (placed) return <Placed {...placed} />;

  const fields = (
    <>
      {custom && name && (
        <p className="picked">
          {t.order.cake}: <strong dir="auto">{name}</strong>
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
              <input
                type="radio"
                name="color"
                checked={cake.color === color}
                onChange={() => setCake({ ...cake, color })}
              />
              <span>
                <i className={`dot cake-${color}`} />
                {t.order.colors[color]}
              </span>
            </label>
          ))}
        </fieldset>
      )}
      <div className="field">
        <label htmlFor="people">{t.order.people}</label>
        <input {...field('people')} type="number" inputMode="numeric" min={1} max={1000} step={1} required />
      </div>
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
    </>
  );
  // With other things in the basket the day is asked there, once for everything
  const alone = !old && !basket.lines.length;

  return (
    <>
      <PageTop heading={t.order.heading} text={alone ? (user ? t.order.introAccount : t.order.intro) : undefined} />
      <div className="wrap page order">
        <div className="order-cake">
          {custom ? (
            <>
              <CakeBox name={cake.name ?? ''} color={cake.color} label={`${t.order.name}: ${cake.name || '-'}`} />
              <p>{t.order.drawing}</p>
            </>
          ) : (
            <div className="chosen">
              <div className="item-picture">
                {photo ? <img src={photo} alt="" width="800" height="800" /> : <Logo />}
              </div>
              <div>
                <h2 dir="auto">{name}</h2>
                {item && (
                  <p className="price">
                    <bdi>{money(item.priceCents)}</bdi>
                  </p>
                )}
                {!old && <Link to="/menu?group=CAKE">{t.order.change}</Link>}
              </div>
            </div>
          )}
        </div>

        {alone ? (
          <Checkout
            lines={[line]}
            items={items}
            onPlaced={(placedId) =>
              setPlaced({ id: placedId, text: basketText([line], basket.delivery, items, language) })
            }
            onOther={toBasket}
            other={
              <button className="button soft" value="other">
                {t.basket.addMore}
              </button>
            }
          >
            {fields}
          </Checkout>
        ) : (
          <form onSubmit={toBasket}>
            {fields}
            <div className="send">
              <button className="button" disabled={full}>
                {old ? t.basket.save : t.basket.add}
              </button>
              <p>{full ? t.basket.full(maxCakes) : t.basket.dayLater}</p>
              <Link to="/basket" className="link">
                {t.basket.back}
              </Link>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
