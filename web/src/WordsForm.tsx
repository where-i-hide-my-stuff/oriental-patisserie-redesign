import { useLanguage } from './language';
import { go } from './router';

// What to write on the cake. The words go along to the order page
export function WordsForm({ words, setWords }: { words: string; setWords: (words: string) => void }) {
  const { t } = useLanguage();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        go(`/order?name=${encodeURIComponent(words)}`);
      }}
    >
      <div className="field">
        <label htmlFor="try">{t.home.tryLabel}</label>
        <input id="try" value={words} onChange={(e) => setWords(e.target.value)} maxLength={40} autoComplete="off" />
      </div>
      <button className="button">{t.menu.orderCake}</button>
    </form>
  );
}
