import { useRef, useState } from 'react';
import { EmptyBox } from '../art';
import { basketText, itemOf, Line, nameOf } from '../basket';
import { Checkout } from '../Checkout';
import { Field } from '../Field';
import { Item, picture } from '../item';
import { useLanguage } from '../language';
import { Logo } from '../Logo';
import { money } from '../money';
import { PageTop } from '../PageTop';
import { Placed } from '../Placed';
import { Quantity } from '../Quantity';
import { Link } from '../router';
import { useBasket } from '../useBasket';
import { useMenu } from '../useMenu';
import { orderLines } from '../whatsapp';

export function Basket() {
  const { language, t } = useLanguage();
  const { lines, put, remove, empty, delivery } = useBasket();
  const { items } = useMenu(lines.length > 0);
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);
  const [placed, setPlaced] = useState<{ id: number; text: string } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  if (placed) return <Placed {...placed} />;
  if (!lines.length)
    return (
      <>
        <PageTop heading={t.basket.heading} text={sent ? t.basket.emptied : t.basket.nothing} />
        <div className="wrap page nothing">
          <EmptyBox />
          <Link to="/menu" className="button">
            {t.home.menu}
          </Link>
        </div>
      </>
    );

  // Things the shop took off the menu stay visible, but are not ordered
  const wanted = lines.filter((line) => !line.item || !items || itemOf(line, items));
  const price = (line: Line) => (items && itemOf(line, items)?.priceCents) || 0;
  const total = wanted.reduce((sum, line) => sum + price(line) * line.quantity, 0);
  const unpriced = wanted.some((line) => !price(line));

  function takeOut(line: Line, name: string) {
    // What was written about a cake cannot be brought back
    if (line.cake && !confirm(t.basket.removeAsk(name))) return;
    remove(line.id);
    heading.current?.focus();
  }

  return (
    <>
      <PageTop heading={t.basket.heading} text={t.basket.intro} />
      <div className="wrap page basket">
        <section aria-labelledby="chosen">
          <h2 id="chosen" ref={heading} tabIndex={-1}>
            {t.basket.chosen}
          </h2>
          <ul>
            {lines.map((line) => {
              const name = nameOf(line, items, language) || t.basket.ownCake;
              return (
                <li key={line.id}>
                  <Photo item={items ? itemOf(line, items) : undefined} />
                  <div>
                    <h3 dir="auto">{name}</h3>
                    {line.cake && <p className="details">{orderLines(line.cake, language)}</p>}
                    {!wanted.includes(line) ? (
                      <p className="gone">{t.basket.gone}</p>
                    ) : (
                      items && (
                        <p className="price">
                          <bdi>{price(line) ? money(price(line) * line.quantity) : t.menu.askPrice}</bdi>
                        </p>
                      )
                    )}
                    {/* Both prices are for one */}
                    {!!line.priceCents && price(line) > 0 && line.priceCents !== price(line) && (
                      <small>{t.basket.newPrice(money(line.priceCents), money(price(line)))}</small>
                    )}
                    <div className="actions">
                      {line.cake ? (
                        <Link to={`/order?edit=${line.id}`} className="link">
                          {t.basket.change}
                          <span className="hidden">: {name}</span>
                        </Link>
                      ) : (
                        wanted.includes(line) && (
                          <Quantity
                            name={name}
                            value={line.quantity}
                            onChange={(quantity) => (quantity > 0 ? put({ ...line, quantity }) : takeOut(line, name))}
                          />
                        )
                      )}
                      <button type="button" className="link" onClick={() => takeOut(line, name)}>
                        {t.basket.remove}
                        <span className="hidden">: {name}</span>
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {items && total > 0 && (
            <p className="total">
              <span>{t.basket.total}</span> <bdi>{money(total)}</bdi>
              {unpriced && <small>{t.basket.unpriced}</small>}
            </p>
          )}
          <Link to="/menu" className="button soft">
            {t.basket.chooseMore}
          </Link>
        </section>

        {wanted.length > 0 && (
          <div>
            <Checkout
              lines={wanted}
              items={items}
              note={note}
              onWhatsapp={() => setSent(true)}
              onPlaced={(id) => {
                setPlaced({ id, text: `\n${basketText(wanted, { ...delivery, note }, items, language)}` });
                empty();
              }}
            >
              <Field
                label={`${t.order.note} (${t.order.optional})`}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                maxLength={400}
              />
            </Checkout>
            {/* WhatsApp does not tell us whether the message was sent */}
            <div role="status">
              {sent && (
                <p className="picked">
                  {t.basket.sentAsk}{' '}
                  <button type="button" className="link" onClick={empty}>
                    {t.basket.empty}
                  </button>
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function Photo({ item }: { item?: Item }) {
  const photo = item && picture(item);
  return (
    <div className="item-picture">
      {photo ? <img src={photo} alt="" width="800" height="800" loading="lazy" /> : <Logo />}
    </div>
  );
}
