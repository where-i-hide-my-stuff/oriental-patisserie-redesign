import { FormEvent, useState } from 'react';
import { CakeBox, CakeColor } from '../art';
import { basketText, CakeDetails, Line, maxCakes, needsForm } from '../basket';
import { Checkout } from '../Checkout';
import { picture } from '../item';
import { useLanguage } from '../language';
import { latinDigits } from '../digits';
import { Field } from '../Field';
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

  const draftOf = asked ?? '';
  const [cake, setCake] = useState<CakeDetails>(() => {
    const words = query.get('name')?.slice(0, 40);
    const typed = basket.draft?.of === draftOf ? basket.draft.cake : {};
    return { color: 'raspberry', ...(old ? old.cake : { ...typed, ...(words && { name: words }) }) };
  });
  function change(more: CakeDetails) {
    setCake({ ...cake, ...more });
    if (!old) basket.setDraft({ of: draftOf, cake: { ...cake, ...more } });
  }
  const [id] = useState(() => old?.id ?? requestId());
  const [placed, setPlaced] = useState<{ id: number; text: string } | null>(null);

  const field = (key: 'name' | 'people' | 'flavor' | 'note') => ({
    id: key,
    value: cake[key] ?? '',
    onChange: (e: { target: { value: string } }) =>
      change({ [key]: key === 'people' ? latinDigits(e.target.value) : e.target.value }),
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
    basket.setDraft(null);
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
      <Field label={optional(t.order.name)} {...field('name')} maxLength={40} autoComplete="off" />
      {custom && (
        <fieldset className="choices swatches">
          <legend>{t.order.color}</legend>
          {colors.map((color) => (
            <label key={color}>
              <input type="radio" name="color" checked={cake.color === color} onChange={() => change({ color })} />
              <span>
                <i className={`dot cake-${color}`} />
                {t.order.colors[color]}
              </span>
            </label>
          ))}
        </fieldset>
      )}
      <Field
        label={t.order.people}
        wrong={t.form.people}
        {...field('people')}
        inputMode="numeric"
        pattern="[1-9][0-9]{0,2}|1000"
        autoComplete="off"
        required
      />
      {custom && <Field label={optional(t.order.flavor)} {...field('flavor')} maxLength={60} />}
      <Field label={optional(t.order.note)} hint={t.order.noteHint} {...field('note')} rows={3} maxLength={400} />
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
            onPlaced={(placedId) => {
              setPlaced({ id: placedId, text: basketText([line], basket.delivery, items, language) });
              basket.setDraft(null);
            }}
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
