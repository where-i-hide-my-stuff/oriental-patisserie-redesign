import { Arrow, Bow, CakeBox, PaperPrint } from '../art';
import { brand } from '../brand';
import { picture } from '../item';
import { Logo } from '../Logo';
import { money } from '../money';
import cortina from '../photos/cortina.webp';
import croissants from '../photos/croissants.webp';
import kitchen from '../photos/kitchen.webp';
import { Link } from '../router';
import { WordsForm } from '../WordsForm';
import type { HomeProps } from './Home';

// Design 2, gift box. The idea: a gold satin ribbon and white paper, as if every part of the page is wrapped
export function HomeBox({ t, cakes, words, setWords }: HomeProps) {
  return (
    <>
      <section data-part="offer" className="overflow-hidden pb-16 lg:pb-24">
        <div className="grid justify-items-center gap-4 px-(--side) pt-6 text-center lg:pt-10">
          <h1 className="max-w-3xl text-4xl sm:text-5xl lg:text-6xl">{t.home.heading}</h1>
          <p className="max-w-lg text-lg text-quiet lg:text-xl">{t.home.intro}</p>
          <div className="actions mt-2 justify-center">
            <Link to="/order" className="button">
              {t.nav.order}
            </Link>
            <Link to="/menu" className="button outline border-brand! text-brand!">
              {t.home.menu}
            </Link>
          </div>
        </div>
        {/* The gift: the ribbon runs from one side of the screen to the other, behind the photo */}
        <div className="relative mt-20 grid place-items-center px-(--side)">
          <div className="ribbon absolute inset-x-0 top-[calc(50%-1.75rem)] h-14" />
          <div className="relative w-full max-w-lg">
            <img
              src={cortina}
              alt={t.home.cortinaPhoto}
              width="900"
              height="900"
              fetchPriority="high"
              className="block h-auto w-full border-12 border-solid border-gold"
            />
            <Bow className="absolute inset-x-0 -top-14 mx-auto w-44" />
          </div>
        </div>
      </section>

      <section
        data-part="cakes"
        aria-labelledby="cakes"
        className="relative isolate overflow-hidden bg-tint px-(--side) py-16 lg:py-24"
      >
        <PaperPrint className="absolute inset-0 -z-1 size-full opacity-35" />
        <div className="grid justify-items-center gap-2 text-center">
          <h2 id="cakes" className="text-4xl lg:text-5xl">
            {t.home.makeHeading}
          </h2>
          <p className="text-lg">{t.home.captions.CAKE}</p>
          {!brand.menuConfirmed && <p className="todo-note mt-4!">{t.menu.sample}</p>}
        </div>
        <ul className="m-0 mt-10 grid list-none grid-cols-2 gap-4 p-0 lg:grid-cols-4 lg:gap-8">
          {cakes.map((item) => {
            const photo = picture(item);
            return (
              <li key={item.id}>
                <Link
                  to={`/order?cake=${encodeURIComponent(item.name)}`}
                  className="go group relative flex h-full flex-col bg-page p-2 text-text no-underline shadow-[0_0.25rem_1rem_rgb(125_89_0/0.18)] lg:p-3"
                >
                  {photo ? (
                    <img
                      src={photo}
                      alt=""
                      width="800"
                      height="800"
                      loading="lazy"
                      className="block aspect-square h-auto w-full object-cover"
                    />
                  ) : (
                    <span className="grid aspect-square place-items-center bg-gold p-6 text-on-gold">
                      <Logo />
                    </span>
                  )}
                  <span className="tag absolute end-0 top-4 grid h-10 w-24 origin-right place-items-center ps-3 font-display text-lg font-bold transition-transform duration-200 group-hover:-rotate-4 lg:top-6">
                    <bdi>{money(item.priceCents)}</bdi>
                  </span>
                  <span className="grid grow place-items-center px-1 pt-3 pb-2 text-center font-display text-lg leading-snug font-bold group-hover:underline lg:text-2xl">
                    <bdi>{item.name}</bdi>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-10 grid justify-items-center">
          <Link to="/menu" className="button">
            {t.home.menu}
          </Link>
        </div>
      </section>

      <section data-part="words" aria-labelledby="words" className="px-(--side) py-16 lg:py-24">
        <div className="mx-auto grid max-w-5xl items-center gap-8 lg:grid-cols-2 lg:gap-16">
          <h2 id="words" className="text-center text-4xl lg:col-span-2 lg:text-5xl">
            {t.home.howHeading}
          </h2>
          <div className="mx-auto w-full max-w-md">
            <CakeBox name={words || t.home.onCake} label={`${t.order.name}: ${words || t.home.onCake}`} />
          </div>
          <WordsForm words={words} setWords={setWords} />
        </div>
      </section>

      <section
        data-part="more"
        aria-label={t.home.moreLabel}
        className="grid gap-4 px-(--side) lg:grid-cols-2 lg:gap-8"
      >
        <Link
          to="/menu?group=CROISSANT"
          className="go grid content-start justify-items-center gap-1 text-center no-underline"
        >
          <img
            src={croissants}
            alt=""
            width="900"
            height="900"
            loading="lazy"
            className="mb-3 block aspect-[4/3] h-auto w-full object-cover"
          />
          <Kind name={t.menu.groups.CROISSANT} text={t.home.captions.CROISSANT} />
        </Link>
        <Link
          to="/menu?group=PETIT_FOUR"
          className="go mt-8 grid content-start justify-items-center gap-1 text-center no-underline lg:mt-0"
        >
          {/* No photo yet: the lid of a closed box */}
          <span className="relative mb-3 grid aspect-[4/3] w-full place-items-center bg-gold text-on-gold">
            <span className="ribbon absolute inset-x-0 top-1/6 h-6" />
            <span className="block w-1/2 *:w-full!">
              <Logo />
            </span>
          </span>
          <Kind name={t.menu.groups.PETIT_FOUR} text={t.home.captions.PETIT_FOUR} />
        </Link>
      </section>

      <section
        data-part="steps"
        aria-labelledby="steps"
        className="overflow-hidden px-(--side) py-16 text-center lg:py-24"
      >
        <h2 id="steps" className="text-4xl lg:text-5xl">
          {t.home.stepsHeading}
        </h2>
        {/* The three steps hang on one ribbon */}
        <div className="relative mx-auto mt-10 max-w-5xl">
          <div className="ribbon absolute top-5 -right-[50vw] -left-[50vw] h-6 max-lg:hidden" />
          <ol className="relative m-0 grid list-none gap-8 p-0 lg:grid-cols-3">
            {t.home.steps.map((step, i) => (
              <li key={step} className="relative grid justify-items-center gap-3 text-lg lg:text-xl">
                <span className="grid size-16 place-items-center rounded-full border-4 border-solid border-gold bg-page font-display text-3xl font-bold text-brand">
                  {i + 1}
                </span>
                <span className="max-w-56">{step}</span>
              </li>
            ))}
          </ol>
        </div>
        <p className="mx-auto! mt-8! text-lg text-quiet">{t.home.noAccount}</p>
      </section>

      <section data-part="kitchen" aria-labelledby="kitchen" className="grid bg-tint lg:grid-cols-2">
        <img
          src={kitchen}
          alt={t.home.kitchenPhoto}
          width="1300"
          height="1300"
          loading="lazy"
          className="block h-auto w-full"
        />
        <div className="grid content-center justify-items-center gap-4 px-(--side) py-16 text-center lg:px-12">
          <Bow className="w-28" />
          <h2 id="kitchen" className="text-4xl lg:text-5xl">
            {t.home.kitchenHeading}
          </h2>
          <p className="text-lg lg:text-xl">{t.home.kitchenText}</p>
        </div>
      </section>
    </>
  );
}

function Kind({ name, text }: { name: string; text: string }) {
  return (
    <>
      <span className="flex items-center gap-3 font-display text-3xl font-bold text-brand">
        {name}
        <Arrow />
      </span>
      <span className="text-lg text-text">{text}</span>
    </>
  );
}
