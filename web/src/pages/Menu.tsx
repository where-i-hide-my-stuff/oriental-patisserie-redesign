import { useState } from 'react';
import { useAccount } from '../useAccount';
import { brand } from '../brand';
import { Category, categories, Item, localText, picture } from '../item';
import { useLanguage } from '../language';
import { Logo } from '../Logo';
import { money } from '../money';
import { PageTop } from '../PageTop';
import { Link } from '../router';
import { useMenu } from '../useMenu';
import { whatsappLink } from '../whatsapp';

const isGroup = (value: string | null): value is Category => categories.some((category) => category === value);

export function Menu({ query }: { query: URLSearchParams }) {
  const { language, t } = useLanguage();
  const { items, failed, retry } = useMenu();
  const asked = query.get('group');
  const [picked, setPicked] = useState<Category | 'ALL'>(isGroup(asked) ? asked : 'ALL');

  const used = categories.filter((category) => items?.some((item) => item.category === category));
  // A link can ask for a group that has nothing in it
  const chosen = picked !== 'ALL' && used.includes(picked) ? picked : 'ALL';
  const groups = used.filter((category) => chosen === 'ALL' || category === chosen);

  return (
    <>
      <PageTop heading={t.menu.heading} text={t.menu.intro} />
      <div className="wrap page">
        {failed ? (
          <div role="alert" className="notice">
            <p>
              {t.menu.failed} <span dir="auto">{failed}</span>
            </p>
            <button className="button" onClick={retry}>
              {t.menu.retry}
            </button>
          </div>
        ) : !items ? (
          <p role="status">{t.menu.loading}</p>
        ) : !items.length ? (
          <div className="notice">
            <p>{t.menu.empty}</p>
            <a className="button" href={whatsappLink(t.message.fresh)} target="_blank" rel="noreferrer">
              {t.menu.ask}
            </a>
          </div>
        ) : (
          <>
            {!brand.menuConfirmed && <p className="todo-note box:justify-self-center">{t.menu.sample}</p>}
            {used.length > 1 && (
              <fieldset className="choices tabs box:justify-self-center box:justify-center">
                <legend className="hidden">{t.menu.filter}</legend>
                {(['ALL', ...used] as const).map((group) => (
                  <label key={group}>
                    <input type="radio" name="group" checked={chosen === group} onChange={() => setPicked(group)} />
                    <span>{group === 'ALL' ? t.menu.all : t.menu.groups[group]}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {groups.map((group) => (
              <section key={group} aria-labelledby={group}>
                <h2 id={group} className="box:text-center">
                  {t.menu.groups[group]}
                </h2>
                <ul className="menu">
                  {items
                    .filter((item) => item.category === group)
                    .map((item) => (
                      <MenuItem key={item.id} item={item} language={language} />
                    ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>
    </>
  );
}

function MenuItem({ item, language }: { item: Item; language: 'en' | 'ar' }) {
  const photo = picture(item);
  const { t } = useLanguage();
  const { user } = useAccount();
  const { name, description } = localText(item, language);
  return (
    <li>
      <div className="item-picture">
        {photo ? <img src={photo} alt="" width="800" height="800" loading="lazy" /> : <Logo />}
      </div>
      <div className="item-text">
        <h3 dir="auto">{name}</h3>
        <p className="price">
          <bdi>{item.priceCents ? money(item.priceCents) : t.menu.askPrice}</bdi>
        </p>
        {description && <p dir="auto">{description}</p>}
      </div>
      {/* With an account everything can be ordered here. Without one, only a cake needs the form */}
      {item.category === 'CAKE' || user ? (
        <Link to={`/order?cake=${encodeURIComponent(name)}`} className="button soft">
          {item.category === 'CAKE' ? t.menu.orderCake : t.menu.orderItem}
          <span className="hidden">: {name}</span>
        </Link>
      ) : (
        <a className="button soft" href={whatsappLink(t.message.item(name))} target="_blank" rel="noreferrer">
          {t.menu.order}
          <span className="hidden">: {name}</span>
        </a>
      )}
    </li>
  );
}
