import { useLanguage } from './language';
import { PageTop } from './PageTop';
import { Link } from './router';
import { whatsappLink } from './whatsapp';

// After ordering on the website. text: the order again, for people who also tell the shop on WhatsApp
export function Placed({ id, text }: { id: number; text: string }) {
  const { t } = useLanguage();
  return (
    <>
      <PageTop heading={t.order.placed(id)} text={t.order.placedText} />
      <div className="wrap page" role="status">
        <div className="actions">
          <a
            className="button"
            href={whatsappLink(`${t.message.orderNumber(id)}\n${text}`)}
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
}
