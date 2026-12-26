import { brand } from '../brand';
import { useLanguage } from '../language';
import { PageTop } from '../PageTop';
import { Link } from '../router';
import { hasAccounts } from '../useAccount';
import { Fact } from '../Visit';

// Drafts. They say only what this website really does, and what the shop has confirmed
export function Legal({ page }: { page: 'privacy' | 'terms' }) {
  const { language, t } = useLanguage();
  const withServer = import.meta.env.MODE !== 'static';
  const parts = t.legal[page].filter(({ only }) => !only || (only === 'accounts' ? hasAccounts() : withServer));
  return (
    <>
      <PageTop heading={t.titles[page]} />
      <div className="wrap page legal">
        {!brand.legalReviewed && <p className="todo-note">{t.legal.draft}</p>}
        {parts.map(({ heading, text }) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <p>{text}</p>
          </section>
        ))}
        {page === 'terms' && (
          <section>
            <h2>{t.legal.refunds}</h2>
            <p>{hasAccounts() ? t.legal.cancelHere : t.legal.cancel}</p>
            <p>
              <Fact value={brand.refunds?.[language]} what={t.legal.refundRules} />
            </p>
          </section>
        )}
        <Link to="/about" className="button soft">
          {t.legal.ask}
        </Link>
      </div>
    </>
  );
}
