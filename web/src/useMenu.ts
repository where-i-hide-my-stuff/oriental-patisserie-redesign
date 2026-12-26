import { useEffect, useState } from 'react';
import { api } from './api';
import { Item } from './item';

async function wholeMenu() {
  // Loaded only in the static build, so the full website does not carry a second menu
  if (import.meta.env.MODE === 'static') return (await import('./static')).staticMenu();
  const all: Item[] = [];
  for (let page = 1, more = true; more; page++) {
    const data = await api<{ items: Item[]; hasMore: boolean }>(`items?page=${page}&limit=100`);
    all.push(...data.items);
    more = data.hasMore;
  }
  return all;
}

// The menu as visitors see it. items is null until it has loaded. Nothing is loaded when it is not wanted
export function useMenu(wanted = true) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState('');
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!wanted) return;
    let current = true;
    wholeMenu()
      .then((all) => current && setItems(all))
      .catch((e: Error) => current && setFailed(e.message));
    return () => {
      current = false;
    };
  }, [round, wanted]);

  function retry() {
    setFailed('');
    setRound(round + 1);
  }
  return { items, failed, retry };
}
