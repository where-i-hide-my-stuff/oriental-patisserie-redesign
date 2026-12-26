import { ReactNode, useEffect, useRef, useState } from 'react';
import { AccountProvider, hasAccounts, useAccount } from './useAccount';
import { brand, isDraft } from './brand';
import { DesignProvider, DesignSwitch } from './design';
import { EmailLink, findEmailLink } from './EmailLink';
import { useLanguage } from './language';
import { Logo } from './Logo';
import { money } from './money';
import { About } from './pages/About';
import { Home } from './pages/Home';
import { Menu } from './pages/Menu';
import { MyAccount } from './pages/MyAccount';
import { Basket } from './pages/Basket';
import { BasketProvider, useBasket } from './useBasket';
import { Order } from './pages/Order';
import { Link, useAddress } from './router';
import { Texts } from './texts';
import { Visit } from './Visit';
import './site.css';

const pages: Record<string, { title: keyof Texts['titles']; show: (query: URLSearchParams) => ReactNode }> = {
  '/': { title: 'home', show: () => <Home /> },
  // The key starts the page fresh when the link asks for another group or cake
  '/menu': { title: 'menu', show: (query) => <Menu key={String(query)} query={query} /> },
  '/order': { title: 'order', show: (query) => <Order key={String(query)} query={query} /> },
  '/about': { title: 'about', show: () => <About /> },
  '/basket': { title: 'basket', show: () => <Basket /> },
  '/account': { title: 'account', show: (query) => <MyAccount query={query} /> },
};

// The part of the website that visitors see
export const Site = () => (
  <DesignProvider>
    <AccountProvider>
      <BasketProvider>
        <Pages />
      </BasketProvider>
    </AccountProvider>
  </DesignProvider>
);

function Pages() {
  const { language, setLanguage, t } = useLanguage();
  const { pathname, searchParams } = useAddress();
  const path = pathname.replace(/(.)\/$/, '$1');
  const page = Object.hasOwn(pages, path) && (path !== '/account' || hasAccounts()) ? pages[path] : undefined;
  const { user } = useAccount();
  const { lines } = useBasket();
  const count = lines.reduce((sum, { quantity }) => sum + quantity, 0);
  const total = lines.reduce((sum, { quantity, priceCents = 0 }) => sum + quantity * priceCents, 0);
  // A link from an email, until they go to another page
  const [link, setLink] = useState(findEmailLink);
  const main = useRef<HTMLElement>(null);
  const shown = useRef(path);

  useEffect(() => {
    document.title = `${t.titles[page?.title ?? 'missing']} | ${brand.name}`;
  }, [page, t]);

  // Tell screen readers about the new page, but do not take the focus on the first visit
  useEffect(() => {
    if (shown.current !== path) {
      main.current?.focus({ preventScroll: true });
      setLink(null);
    }
    shown.current = path;
  }, [path]);

  const links = [
    ['/', t.nav.home],
    ['/menu', t.nav.menu],
    ['/order', t.nav.order],
    ['/about', t.nav.about],
  ];

  return (
    <div className="site">
      <a className="skip" href="#content">
        {t.skip}
      </a>
      <div className={isDraft ? 'strip draft' : 'strip'}>
        {isDraft && <p>{t.draft}</p>}
        <DesignSwitch />
      </div>
      <header className="top box:relative box:flex-col box:items-center">
        <Link to="/" className="brand box:me-0 box:justify-items-center">
          <Logo label={brand.name} />
          <span className="tagline">{t.tagline}</span>
        </Link>
        <nav aria-label={t.nav.label} className="box:w-full box:max-w-md box:justify-between">
          {links.map(([to, name]) => (
            <Link key={to} to={to} current={path === to}>
              {name}
            </Link>
          ))}
        </nav>
        {hasAccounts() && (
          <Link
            to="/account"
            className="language box:absolute box:start-(--side) box:top-4"
            current={path === '/account'}
          >
            {user ? t.account.nav : t.account.signIn}
          </Link>
        )}
        <button
          className="language box:absolute box:end-(--side) box:top-4"
          lang={language === 'en' ? 'ar' : 'en'}
          onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
        >
          {t.otherLanguage}
        </button>
      </header>
      <main id="content" ref={main} tabIndex={-1}>
        {link ? (
          <EmailLink {...link} />
        ) : page ? (
          page.show(searchParams)
        ) : (
          <div className="wrap page">
            <h1>{t.missing.heading}</h1>
            <p>{t.missing.text}</p>
            <Link to="/" className="button">
              {t.missing.home}
            </Link>
          </div>
        )}
      </main>
      {/* Follows along at the bottom of the screen, with its own place above the footer */}
      <div className="basket-bar" role="status">
        {count > 0 && path !== '/basket' && path !== '/order' && (
          <Link to="/basket">
            <span>{t.basket.see}</span>{' '}
            <span>
              {t.basket.count(count)}
              {total > 0 && (
                <>
                  {language === 'ar' ? '، ' : ', '}
                  <bdi>{money(total)}</bdi>
                </>
              )}
            </span>
          </Link>
        )}
      </div>
      <footer className="bottom">
        {/* The contact page already shows this */}
        {path !== '/about' && (
          <section className="visit" aria-labelledby="find-us">
            <div className="wrap">
              <h2 id="find-us">{t.about.visit}</h2>
              <Visit />
            </div>
          </section>
        )}
        <div className="wrap last">
          <span>{brand.name}</span>
          {import.meta.env.MODE !== 'static' && <a href="/staff">{t.footer.staff}</a>}
        </div>
      </footer>
    </div>
  );
}
