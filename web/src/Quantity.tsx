import { useEffect, useRef, useState } from 'react';
import { maxQuantity } from './basket';
import { latinDigits } from './digits';
import { Item, localText } from './item';
import { useLanguage } from './language';
import { itemLine, useBasket } from './useBasket';

// − 12 +, and the number can be typed too. Below 1 means: take it out
export function Quantity({ name, value, onChange }: { name: string; value: number; onChange: (n: number) => void }) {
  const { t } = useLanguage();
  // While typing the field may be empty or half a number
  const [typed, setTyped] = useState<string | null>(null);

  function step(by: number) {
    setTyped(null);
    onChange(value + by);
  }
  function type(text: string) {
    const digits = latinDigits(text);
    setTyped(digits);
    const number = Number(digits);
    if (Number.isInteger(number) && number >= 1 && number <= maxQuantity) onChange(number);
  }

  return (
    <div className="quantity" role="group" aria-label={name}>
      <button type="button" aria-label={t.basket.less(name)} onClick={() => step(-1)}>
        −
      </button>
      <input
        inputMode="numeric"
        autoComplete="off"
        aria-label={t.basket.howMany(name)}
        value={typed ?? value}
        onChange={(e) => type(e.target.value)}
        onBlur={() => setTyped(null)}
      />
      <button type="button" aria-label={t.basket.more(name)} disabled={value >= maxQuantity} onClick={() => step(1)}>
        +
      </button>
    </div>
  );
}

// On the menu: a button that turns into the number once something is in the basket
export function AddToBasket({ item }: { item: Item }) {
  const { language, t } = useLanguage();
  const { lines, setQuantity } = useBasket();
  const { name } = localText(item, language);
  const quantity = lines.find(({ id }) => id === itemLine(item))?.quantity ?? 0;
  const box = useRef<HTMLDivElement>(null);
  const was = useRef(quantity);

  // The pressed button is gone now, so the keyboard goes on from the one in its place
  useEffect(() => {
    if (!was.current !== !quantity) box.current?.querySelector<HTMLElement>('button:last-child')?.focus();
    was.current = quantity;
  }, [quantity]);

  return (
    <div ref={box}>
      {quantity ? (
        <Quantity name={name} value={quantity} onChange={(next) => setQuantity(item, next)} />
      ) : (
        <button type="button" className="button soft" onClick={() => setQuantity(item, 1)}>
          {t.basket.add}
          <span className="hidden">: {name}</span>
        </button>
      )}
    </div>
  );
}
