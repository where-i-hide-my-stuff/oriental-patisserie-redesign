import type { CakeColor } from './art';
import { useLanguage } from './language';

export const cakeColors: CakeColor[] = ['raspberry', 'butter', 'pistachio', 'sky', 'cocoa'];

export function ColorChoice({ color, onChange }: { color?: CakeColor; onChange: (color: CakeColor) => void }) {
  const { t } = useLanguage();
  return (
    <fieldset className="choices swatches">
      <legend>{t.order.color}</legend>
      {cakeColors.map((one) => (
        <label key={one}>
          <input type="radio" name="color" checked={color === one} onChange={() => onChange(one)} />
          <span>
            <i className={`dot cake-${one}`} />
            {t.order.colors[one]}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
