import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { CakeDetails, Delivery, Line, readBasket } from './basket';
import { brand } from './brand';
import { Item } from './item';
import { dayFromNow } from './whatsapp';

const saved = 'basket';

function read() {
  let text = null;
  try {
    text = localStorage.getItem(saved);
  } catch {
    // Storage can be blocked: the basket then lasts until the page is closed
  }
  return readBasket(text, dayFromNow(brand.daysAhead ?? 0));
}

// What was typed on the order page, for the cake in its address. Kept until the page is closed
type Draft = { of: string; cake: CakeDetails };

type Basket = {
  draft: Draft | null;
  setDraft: (draft: Draft | null) => void;
  lines: Line[];
  delivery: Delivery;
  // Replaces the line with the same id, or adds it
  put: (line: Line) => void;
  // How many of something that is not a cake. 0 takes it out
  setQuantity: (item: Item, quantity: number) => void;
  remove: (id: string) => void;
  setDelivery: (change: Partial<Delivery>) => void;
  empty: () => void;
};
const Context = createContext<Basket | null>(null);

export function useBasket() {
  const basket = useContext(Context);
  if (!basket) throw new Error('useBasket needs a BasketProvider');
  return basket;
}

export const itemLine = (item: Item) => `item-${item.id}`;

export function BasketProvider({ children }: { children: ReactNode }) {
  const [basket, setBasket] = useState(read);
  const [draft, setDraft] = useState<Draft | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(saved, JSON.stringify(basket));
    } catch {
      // See above
    }
  }, [basket]);

  // Changed in another tab
  useEffect(() => {
    const update = (e: StorageEvent) => {
      if (e.key === saved) setBasket(read());
    };
    window.addEventListener('storage', update);
    return () => window.removeEventListener('storage', update);
  }, []);

  const setLines = (change: (lines: Line[]) => Line[]) => setBasket((old) => ({ ...old, lines: change(old.lines) }));
  const put = (line: Line) =>
    setLines((lines) =>
      lines.some(({ id }) => id === line.id) ? lines.map((old) => (old.id === line.id ? line : old)) : [...lines, line],
    );
  const remove = (id: string) => setLines((lines) => lines.filter((line) => line.id !== id));

  return (
    <Context
      value={{
        ...basket,
        draft,
        setDraft,
        put,
        remove,
        setQuantity: (item, quantity) =>
          quantity > 0
            ? put({ id: itemLine(item), item: item.id, name: item.name, priceCents: item.priceCents, quantity })
            : remove(itemLine(item)),
        setDelivery: (change) => setBasket((old) => ({ ...old, delivery: { ...old.delivery, ...change } })),
        empty: () => setLines(() => []),
      }}
    >
      {children}
    </Context>
  );
}
