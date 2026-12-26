import { ReactNode } from 'react';
import { Arrow, CakeTop } from '../art';
import { brand } from '../brand';
import { picture } from '../item';
import { Logo } from '../Logo';
import { money } from '../money';
import cake from '../photos/chocolate-cake.webp';
import croissants from '../photos/croissants.webp';
import kitchen from '../photos/kitchen.webp';
import { Link } from '../router';
import { WordsForm } from '../WordsForm';
import type { HomeProps } from './Home';

// Design 1, chocolate counter. The idea: the shop's own chocolate plaque, gold on brown, returns on every part
export function HomeChocolate({ t, cakes, words, setWords }: HomeProps) {
  return (
    <>
      {/* The upper half of the photo is empty cloth: the headline stands there, and the cake below it */}
      <section
        data-part="offer"
        className="relative isolate flex min-h-[42rem] flex-col md:min-h-[55rem] gap-6 overflow-hidden px-(--side) pt-4 pb-6 lg:min-h-[44rem] lg:justify-center"
      >
        <div className="absolute inset-0 top-28 -z-1 lg:start-[38%] lg:top-0">
          <img
            src={cake}
            alt={t.home.cakePhoto}
            width="1200"
            height="1496"
            fetchPriority="high"
            className="size-full object-cover object-[45%_100%] lg:object-[50%_78%]"
          />
          <div className="absolute inset-0 bg-[linear-gradient(#22100a_0%,rgb(34_16_10/0.55)_22%,transparent_45%,transparent_78%,#22100a_100%)]" />
          <div className="absolute inset-0 bg-linear-to-r from-page to-transparent to-45% max-lg:hidden rtl:bg-linear-to-l" />
        </div>
        <div className="grid max-w-xl gap-4">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl">{t.home.heading}</h1>
          <p className="max-w-md text-lg lg:text-xl">{t.home.intro}</p>
        </div>
        <div className="actions">
          <Link to="/order" className="button">
            {t.nav.order}
          </Link>
          <Link to="/menu" className="button outline border-text! bg-page/60">
            {t.home.menu}
          </Link>
        </div>
      </section>

      {/* The counter: every cake stands on one gold edge, with its price in front */}
      <section data-part="cakes" aria-labelledby="cakes" className="px-(--side) py-16 lg:py-24">
        <h2 id="cakes" className="text-3xl lg:text-5xl">
          {t.home.makeHeading}
        </h2>
        <p className="mt-2! text-lg text-quiet">{t.home.captions.CAKE}</p>
        {!brand.menuConfirmed && <p className="todo-note mt-6! w-fit">{t.menu.sample}</p>}
        <ul className="m-0 mt-8 grid list-none grid-cols-2 gap-y-12 p-0 lg:grid-cols-4">
          {cakes.map((item) => (
            <li key={item.id}>
              <Link
                to={`/order?cake=${encodeURIComponent(item.name)}`}
                className="go group flex h-full flex-col text-text no-underline"
              >
                <span className="relative block border-0 border-b-6 border-solid border-brand px-2 lg:px-3">
                  <Photo src={picture(item)} />
                  <Plaque className="absolute inset-x-0 -bottom-5 mx-auto h-11 w-26 transition-transform duration-200 group-hover:-translate-y-1 group-hover:-rotate-3">
                    <bdi>{money(item.priceCents)}</bdi>
                  </Plaque>
                </span>
                <span className="mt-8 block px-2 text-center font-display text-lg leading-snug font-semibold group-hover:underline lg:text-xl">
                  <bdi>{item.name}</bdi>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link to="/menu" className="button outline mt-12 border-brand! text-brand!">
          {t.home.menu}
        </Link>
      </section>

      <section data-part="words" aria-labelledby="words" className="bg-tint px-(--side) py-16 lg:py-24">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
          <div className="mx-auto w-full max-w-md">
            <CakeTop name={words || t.home.onCake} label={`${t.order.name}: ${words || t.home.onCake}`} />
          </div>
          <div className="grid max-w-lg gap-6">
            <h2 id="words" className="text-3xl lg:text-5xl">
              {t.home.howHeading}
            </h2>
            <WordsForm words={words} setWords={setWords} />
          </div>
        </div>
      </section>

      <section data-part="more" aria-label={t.home.moreLabel} className="grid lg:grid-cols-[2fr_1fr]">
        <Link
          to="/menu?group=CROISSANT"
          className="go relative flex min-h-96 items-end overflow-hidden px-(--side) pb-8 text-white no-underline lg:min-h-[32rem]"
        >
          <img
            src={croissants}
            alt=""
            width="900"
            height="900"
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
          />
          <span className="absolute inset-0 bg-linear-to-t from-page to-transparent to-65%" />
          <Kind name={t.menu.groups.CROISSANT} text={t.home.captions.CROISSANT} />
        </Link>
        <Link
          to="/menu?group=PETIT_FOUR"
          className="go flex min-h-64 flex-col justify-between gap-8 bg-brand p-(--side) text-on-brand no-underline lg:p-12"
        >
          <span className="block w-40 *:w-full!">
            <Logo />
          </span>
          <Kind name={t.menu.groups.PETIT_FOUR} text={t.home.captions.PETIT_FOUR} />
        </Link>
      </section>

      <section data-part="steps" aria-labelledby="steps" className="px-(--side) py-16 lg:py-24">
        <h2 id="steps" className="text-3xl lg:text-5xl">
          {t.home.stepsHeading}
        </h2>
        <ol className="m-0 mt-8 grid list-none gap-8 p-0 lg:grid-cols-3">
          {t.home.steps.map((step, i) => (
            <li key={step} className="flex items-center gap-4 text-lg lg:flex-col lg:items-start lg:text-xl">
              <Plaque className="h-14 w-20 shrink-0 text-2xl">{i + 1}</Plaque>
              {step}
            </li>
          ))}
        </ol>
        <p className="mt-8! text-lg text-quiet">{t.home.noAccount}</p>
      </section>

      <section
        data-part="kitchen"
        aria-labelledby="kitchen"
        className="relative overflow-hidden bg-[#0a0906] text-white lg:flex lg:min-h-[40rem] lg:items-center"
      >
        <img
          src={kitchen}
          alt={t.home.kitchenPhoto}
          width="1300"
          height="1300"
          loading="lazy"
          className="block h-auto w-full lg:absolute lg:inset-y-0 lg:end-0 lg:h-full lg:w-[58%] lg:object-cover lg:object-[60%_20%]"
        />
        <div className="absolute inset-y-0 start-[42%] w-1/4 bg-linear-to-r from-[#0a0906] to-transparent max-lg:hidden rtl:bg-linear-to-l" />
        <div className="relative grid gap-3 px-(--side) py-10 lg:max-w-1/2">
          <h2 id="kitchen" className="text-3xl lg:text-5xl">
            {t.home.kitchenHeading}
          </h2>
          <p className="text-lg lg:text-xl">{t.home.kitchenText}</p>
        </div>
      </section>
    </>
  );
}

function Photo({ src }: { src: string | null }) {
  return src ? (
    <img
      src={src}
      alt=""
      width="800"
      height="800"
      loading="lazy"
      className="block aspect-square h-auto w-full rounded-t-[0.75rem] object-cover"
    />
  ) : (
    <span className="grid aspect-square place-items-center rounded-t-[0.75rem] bg-tint p-6 text-brand">
      <Logo />
    </span>
  );
}

// Like the oval of chocolate on the shop's cakes
function Plaque({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={`plaque grid place-items-center font-display font-bold ${className}`}>
      <span>{children}</span>
    </span>
  );
}

function Kind({ name, text }: { name: string; text: string }) {
  return (
    <span className="relative grid gap-1">
      <span className="flex items-center gap-3 font-display text-3xl font-bold lg:text-4xl">
        {name}
        <Arrow />
      </span>
      <span className="text-lg">{text}</span>
    </span>
  );
}
