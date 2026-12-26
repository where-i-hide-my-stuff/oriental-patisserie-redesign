import { ColorChoice } from './ColorChoice';
import { useLanguage } from './language';
import { go } from './router';

import type { CakeColor } from './art';

type Props = {
  words: string;
  setWords: (words: string) => void;
  color: CakeColor;
  setColor: (color: CakeColor) => void;
};

// What to write on the cake, and its color. Both go along to the order page
export function WordsForm({ words, setWords, color, setColor }: Props) {
  const { t } = useLanguage();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        go(`/order?name=${encodeURIComponent(words)}&color=${color}`);
      }}
    >
      <div className="field">
        <label htmlFor="try">{t.home.tryLabel}</label>
        <input id="try" value={words} onChange={(e) => setWords(e.target.value)} maxLength={40} autoComplete="off" />
      </div>
      <ColorChoice color={color} onChange={setColor} />
      <button className="button">{t.menu.orderCake}</button>
    </form>
  );
}
