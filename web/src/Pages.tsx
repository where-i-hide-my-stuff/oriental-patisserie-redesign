type Props = { page: number; hasMore: boolean; setPage: (page: number) => void; back?: string; next?: string };

// The two buttons under a long list
export function Pages({ page, hasMore, setPage, back = 'Previous', next = 'Next' }: Props) {
  if (page === 1 && !hasMore) return null;
  return (
    <div className="actions">
      {page > 1 && (
        <button className="button soft" onClick={() => setPage(page - 1)}>
          {back}
        </button>
      )}
      {hasMore && (
        <button className="button soft" onClick={() => setPage(page + 1)}>
          {next}
        </button>
      )}
    </div>
  );
}
