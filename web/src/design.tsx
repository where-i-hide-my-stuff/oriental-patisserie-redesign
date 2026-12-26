import { createContext, ReactNode, useContext, useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLanguage } from './language';

// Two designs to compare. Once one is chosen: delete this file, the other home page and its colors in styles.css
export const designs = ['chocolate', 'box'] as const;
export type Design = (typeof designs)[number];

const saved = 'design';
const isDesign = (value: string | null): value is Design => designs.some((design) => design === value);

// A link can ask for a design: /?design=box
function firstDesign(): Design {
  const asked = new URLSearchParams(location.search).get(saved);
  if (isDesign(asked)) return asked;
  try {
    const choice = localStorage.getItem(saved);
    if (isDesign(choice)) return choice;
  } catch {
    // Storage can be blocked: start with the first design
  }
  return 'chocolate';
}

// The part of the page in the middle of the screen, so the other design opens at the same part
function partInView() {
  const parts = [...document.querySelectorAll<HTMLElement>('[data-part]')];
  const middle = innerHeight / 2;
  return parts.find((part) => {
    const { top, bottom } = part.getBoundingClientRect();
    return top <= middle && bottom > middle;
  })?.dataset.part;
}

const Context = createContext<{ design: Design; setDesign: (next: Design) => void }>({
  design: 'chocolate',
  setDesign: () => {},
});

export function DesignProvider({ children }: { children: ReactNode }) {
  const [design, setDesign] = useState(firstDesign);

  useLayoutEffect(() => {
    document.documentElement.dataset.design = design;
    // The staff pages have their own look
    return () => {
      delete document.documentElement.dataset.design;
    };
  }, [design]);

  function choose(next: Design) {
    const part = scrollY > 0 ? partInView() : undefined;
    flushSync(() => setDesign(next));
    if (part) document.querySelector(`[data-part="${part}"]`)?.scrollIntoView({ block: 'start' });
    try {
      localStorage.setItem(saved, next);
    } catch {
      // The choice then lasts until the page is closed
    }
  }

  return <Context value={{ design, setDesign: choose }}>{children}</Context>;
}

export const useDesign = () => useContext(Context);

// Always in view, to compare the same part of a page in both designs
export function DesignSwitch() {
  const { design, setDesign } = useDesign();
  const { t } = useLanguage();
  return (
    <div
      role="group"
      aria-label={t.design.label}
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 mx-auto flex w-max rounded-full bg-white p-1 text-ink shadow-[0_0.5rem_1.5rem_rgb(34_16_10/0.4)]"
    >
      {designs.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={design === name}
          onClick={() => setDesign(name)}
          className="min-h-11 cursor-pointer rounded-full border-0 bg-transparent px-4 font-[inherit] text-base text-inherit outline-ink aria-pressed:bg-ink aria-pressed:font-semibold aria-pressed:text-white"
        >
          {t.design[name]}
        </button>
      ))}
    </div>
  );
}
