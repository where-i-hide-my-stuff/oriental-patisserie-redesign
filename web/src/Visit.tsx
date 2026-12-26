import { brand } from './brand';
import { useLanguage } from './language';
import { whatsappLink } from './whatsapp';

// Where the shop is, when it is open and how to reach it. At the bottom of every page
export function Visit() {
  const { language, t } = useLanguage();
  return (
    <>
      <dl>
        <div>
          <dt className="hidden">{t.about.address}</dt>
          <dd>
            <Fact value={brand.address?.[language]} what={t.about.address} />
            <br />
            {t.about.city}
          </dd>
        </div>
        <div>
          <dt className="hidden">{t.about.hours}</dt>
          <dd>
            <Fact value={brand.hours?.[language]} what={t.about.hours} />
          </dd>
        </div>
        <div>
          <dt className="hidden">{t.about.phone}</dt>
          <dd>
            {brand.phone ? (
              <a dir="ltr" href={`tel:${brand.phone.replace(/[^+\d]/g, '')}`}>
                {brand.phone}
              </a>
            ) : (
              <Fact value={null} what={t.about.phone} />
            )}
          </dd>
        </div>
        <div>
          <dt className="hidden">{t.about.delivery}</dt>
          <dd>
            <Fact value={brand.delivery?.[language]} what={t.about.delivery} />
          </dd>
        </div>
      </dl>
      <div className="actions">
        <a className="button light" href={whatsappLink(t.message.question)} target="_blank" rel="noreferrer">
          {t.about.whatsapp}
        </a>
        <a className="button outline" href={brand.instagram} target="_blank" rel="noreferrer">
          {t.about.instagram}
        </a>
      </div>
    </>
  );
}

// A fact about the shop, or a marked placeholder while it is not confirmed
export function Fact({ value, what }: { value: string | null | undefined; what: string }) {
  const { t } = useLanguage();
  return value ? <>{value}</> : <mark className="todo">{t.toConfirm(what)}</mark>;
}
