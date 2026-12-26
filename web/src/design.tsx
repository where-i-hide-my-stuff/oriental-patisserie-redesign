import { createContext, ReactNode, useContext, useLayoutEffect, useState } from 'react';
import { useLanguage } from './language';

// Two designs, and visitors choose. To keep only one: delete this file, the other home page and its colors in styles.css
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
    setDesign(next);
    try {
      localStorage.setItem(saved, next);
    } catch {
      // The choice then lasts until the page is closed
    }
  }

  return <Context value={{ design, setDesign: choose }}>{children}</Context>;
}

export const useDesign = () => useContext(Context);

// In the strip at the top, so it never covers anything
export function DesignSwitch() {
  const { design, setDesign } = useDesign();
  const { t } = useLanguage();
  return (
    <div role="group" aria-label={t.design.label} className="ms-auto flex shrink-0 rounded-full bg-white text-ink">
      {designs.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={design === name}
          onClick={() => setDesign(name)}
          className="min-h-11 cursor-pointer rounded-full border-0 bg-transparent px-3 font-[inherit] text-sm text-inherit outline-ink aria-pressed:bg-ink aria-pressed:font-semibold aria-pressed:text-white"
        >
          {t.design[name]}
        </button>
      ))}
    </div>
  );
}
