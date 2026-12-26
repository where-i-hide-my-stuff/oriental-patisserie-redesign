import { ReactNode, useEffect, useRef, useState } from 'react';
import { useLanguage } from './language';
import { useAccount } from './useAccount';

type Connection = { saveData?: boolean; effectiveType?: string };

// Less motion, a data saver or a slow connection: then only the picture, and a button for the video
export function quiet() {
  const { connection } = navigator as Navigator & { connection?: Connection };
  return (
    !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
    !!connection?.saveData ||
    /2g|3g/.test(connection?.effectiveType ?? '')
  );
}

type Props = {
  src: string;
  // The picture. The video starts and ends with the same picture, so nothing jumps
  children: ReactNode;
  // How the video fills its place. The same as for the picture
  className?: string;
  // Where the button is
  corner?: string;
};

// A picture that starts to move. The box around it needs a position
export function Clip({ src, children, className = '', corner = 'end-2 bottom-2' }: Props) {
  const { t } = useLanguage();
  const { user } = useAccount();
  const staff = !!user && user.role !== 'CUSTOMER';
  const video = useRef<HTMLVideoElement>(null);
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  // What the person chose with the button. It wins over everything else
  const [choice, setChoice] = useState<'play' | 'stop' | null>(null);

  // After the text and the pictures, never before them
  useEffect(() => {
    if (quiet() || staff) return;
    let timer = 0;
    const later = () => (timer = window.setTimeout(() => setLoad(true), 500));
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('load', later);
    };
  }, [staff]);

  // Too slow: stay with the picture. Whoever asked for the video waits as long as they like
  useEffect(() => {
    if (!load || ready || choice) return;
    const timer = setTimeout(() => setLoad(false), 8000);
    return () => clearTimeout(timer);
  }, [load, ready, choice]);

  // Only while it is on the screen
  useEffect(() => {
    const element = video.current;
    if (!element || !ready || choice === 'stop') return;
    // A browser can refuse, to save the battery for example. The button is still there
    const start = () => void element.play().catch(() => setPlaying(false));
    if (!globalThis.IntersectionObserver) {
      start();
      return;
    }
    const observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : element.pause()));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ready, choice]);

  function press() {
    if (playing) {
      setChoice('stop');
      video.current?.pause();
      return;
    }
    setChoice('play');
    setLoad(true);
    // Right in the click: some browsers only allow it there
    if (ready) void video.current?.play().catch(() => {});
  }

  return (
    <>
      {children}
      {load && (
        <video
          ref={video}
          src={src}
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          onCanPlayThrough={() => setReady(true)}
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setLoad(false)}
          className={`absolute inset-0 size-full object-cover ${className} ${ready ? '' : 'invisible'}`}
        />
      )}
      <button
        type="button"
        aria-label={playing ? t.home.stopVideo : t.home.playVideo}
        onClick={press}
        className={`absolute z-1 grid size-11 cursor-pointer place-items-center rounded-full border border-solid border-white/60 bg-[rgb(0_0_0/0.65)] p-0 text-white ${corner}`}
      >
        <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
          <path d={playing ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M8 5v14l11-7z'} />
        </svg>
      </button>
    </>
  );
}
