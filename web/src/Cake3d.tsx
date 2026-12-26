import { ReactNode, useEffect, useRef, useState } from 'react';
import type { CakeColor } from './art';
import type { CakeScene } from './cakeScene';
import { quiet } from './Clip';
import { useLanguage } from './language';

type Props = {
  name: string;
  color: CakeColor;
  label: string;
  boxed: boolean;
  // The flat drawing. It keeps the place, and stays when 3D does not work
  children: ReactNode;
};

// The cake in 3D, over its drawing. It loads when the person comes near it
export function Cake3d({ name, color, label, boxed, children }: Props) {
  const { t } = useLanguage();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<CakeScene | null>(null);
  const [near, setNear] = useState(false);
  const [out, setOut] = useState(false);

  useEffect(() => {
    if (quiet() || !box.current) return;
    if (!globalThis.IntersectionObserver) {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), {
      rootMargin: '300px',
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = canvas.current;
    if (!near || !element) return;
    let current = true;
    let made: CakeScene | undefined;
    import('./cakeScene')
      .then(({ startCake }) =>
        startCake({
          canvas: element,
          boxed,
          onLost: () => current && setScene(null),
          onTap: () => setOut((before) => !before),
        }),
      )
      .then((ready) => {
        made = ready;
        if (current) setScene(ready);
        else ready.stop();
      })
      // The drawing is still there
      .catch(() => {});
    return () => {
      current = false;
      setScene(null);
      made?.stop();
    };
  }, [near, boxed]);

  useEffect(() => scene?.show(name, color), [scene, name, color]);
  useEffect(() => scene?.slice(out), [scene, out]);

  return (
    <div className={`cake-${color} grid gap-4`}>
      <div ref={box} className="relative">
        <div className={scene ? 'invisible' : undefined}>{children}</div>
        {near && (
          <canvas
            ref={canvas}
            role="img"
            aria-label={label}
            aria-hidden={!scene}
            className={`absolute inset-0 size-full cursor-grab touch-pan-y font-display active:cursor-grabbing ${scene ? '' : 'invisible'}`}
          />
        )}
      </div>
      {scene && (
        <div className="actions justify-center">
          <button
            type="button"
            className="button outline border-brand! text-brand! hover:bg-brand! hover:text-on-brand!"
            onClick={() => scene.turn()}
          >
            {t.home.turnCake}
          </button>
          <button
            type="button"
            className="button outline border-brand! text-brand! hover:bg-brand! hover:text-on-brand!"
            onClick={() => setOut(!out)}
          >
            {out ? t.home.sliceBack : t.home.sliceOut}
          </button>
        </div>
      )}
      <p className="text-center text-sm text-quiet">{t.order.drawing}</p>
    </div>
  );
}
