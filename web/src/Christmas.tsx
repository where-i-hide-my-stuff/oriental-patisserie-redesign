import { Clip } from './Clip';
import { useLanguage } from './language';
import christmas from './photos/christmas.webp';
import { whatsappLink } from './whatsapp';

// December 1 to January 6
export const christmasTime = (day = new Date()) =>
  day.getMonth() === 11 || (day.getMonth() === 0 && day.getDate() <= 6);

// On the home page in its season only. It goes away and comes back by itself
export function Christmas() {
  const { t } = useLanguage();
  if (!christmasTime()) return null;
  return (
    <section aria-labelledby="christmas" className="bg-[#0b2a1b] px-(--side) py-16 text-white lg:py-24">
      <div className="grid items-center gap-8 md:grid-cols-2 lg:gap-16">
        <div className="relative mx-auto aspect-[4/5] w-full max-w-80 overflow-hidden rounded-(--radius) md:order-1">
          <Clip src="/video/christmas.mp4" className="object-[50%_60%]">
            <img
              src={christmas}
              alt={t.home.christmasPhoto}
              width="360"
              height="640"
              loading="lazy"
              className="absolute inset-0 size-full object-cover object-[50%_60%]"
            />
          </Clip>
        </div>
        <div className="grid justify-items-start gap-4">
          <h2 id="christmas">{t.home.christmasHeading}</h2>
          <p className="max-w-md text-lg lg:text-xl">{t.home.christmasText}</p>
          <a
            href={whatsappLink(t.home.christmasMessage)}
            target="_blank"
            rel="noreferrer"
            className="button bg-white! text-[#0b2a1b]!"
          >
            {t.menu.ask}
          </a>
        </div>
      </div>
    </section>
  );
}
