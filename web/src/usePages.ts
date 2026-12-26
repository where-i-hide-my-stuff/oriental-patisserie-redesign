import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

// A list that is read page by page. onError must stay the same between renders, like a state setter
export function usePages<T>(path: string, onError: (message: string) => void) {
  const [data, setData] = useState<{ items: T[]; hasMore: boolean }>({ items: [], hasMore: false });
  const [page, setPage] = useState(1);
  const [round, setRound] = useState(0);
  // Until the first answer, so a list does not say it is empty too early
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // A slow answer for an earlier page must not replace the page shown now
    let current = true;
    api<{ items: T[]; hasMore: boolean }>(`${path}${path.includes('?') ? '&' : '?'}page=${page}`)
      .then((next) => {
        if (!current) return;
        // The last row of a page was deleted: go back one page
        if (!next.items.length && page > 1) setPage(page - 1);
        else setData(next);
      })
      .catch((e: Error) => current && onError(e.message))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [path, page, round, onError]);

  const reload = useCallback(() => setRound((n) => n + 1), []);
  return { ...data, loading, page, setPage, reload };
}
