import { MouseEvent, ReactNode, useEffect, useState } from 'react';

const moved = 'moved';

export function go(to: string) {
  history.pushState(null, '', to);
  window.dispatchEvent(new Event(moved));
  scrollTo(0, 0);
}

// The current address, kept up to date by links and the back button
export function useAddress() {
  const [address, setAddress] = useState(() => location.pathname + location.search);
  useEffect(() => {
    const update = () => setAddress(location.pathname + location.search);
    window.addEventListener('popstate', update);
    window.addEventListener(moved, update);
    return () => {
      window.removeEventListener('popstate', update);
      window.removeEventListener(moved, update);
    };
  }, []);
  return new URL(address, location.origin);
}

type Props = { to: string; className?: string; current?: boolean; children: ReactNode };

export function Link({ to, className, current, children }: Props) {
  function click(e: MouseEvent) {
    // Leave "open in a new tab" to the browser
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    go(to);
  }
  return (
    <a href={to} className={className} aria-current={current ? 'page' : undefined} onClick={click}>
      {children}
    </a>
  );
}
