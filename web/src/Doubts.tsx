import { useLanguage } from './language';
import { Link } from './router';
import { whatsappLink } from './whatsapp';

// What people wonder before they order, and the last step of the home page
export function Doubts() {
  const { t } = useLanguage();
  return (
    <section aria-labelledby="doubts" className="px-(--side) py-16 lg:py-24">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
        <h2 id="doubts">{t.home.doubtsHeading}</h2>
        <div className="grid gap-8">
          <dl className="m-0 grid gap-6">
            {t.home.doubts.map(([question, answer]) => (
              <div key={question}>
                <dt className="text-xl font-semibold">{question}</dt>
                <dd className="m-0 mt-1 max-w-xl text-lg text-quiet">{answer}</dd>
              </div>
            ))}
          </dl>
          <div className="actions">
            <Link to="/order" className="button">
              {t.nav.order}
            </Link>
            <a
              href={whatsappLink(t.message.question)}
              target="_blank"
              rel="noreferrer"
              className="button outline border-brand! text-brand! hover:bg-brand! hover:text-on-brand!"
            >
              {t.menu.ask}
            </a>
          </div>
          <p>{t.home.noAccount}</p>
        </div>
      </div>
    </section>
  );
}
