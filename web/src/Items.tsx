import { useEffect, useRef, useState } from 'react';
import { api } from './api';
import { Item, picture } from './item';
import { ItemForm } from './ItemForm';
import { money } from './money';
import { Pages } from './Pages';
import { texts } from './texts';
import { usePages } from './usePages';

const groupNames = texts.en.menu.groups;

// The menu, for staff. Visitors see pages/Menu.tsx
export function Items() {
  // The item in the form, 'new' for an empty form, or null for the list
  const [open, setOpen] = useState<Item | 'new' | null>(null);
  const [error, setError] = useState('');
  const { items, hasMore, page, setPage, reload, loading } = usePages<Item>('items', setError);
  const opener = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Back to where the person was in the list
  useEffect(() => {
    if (!open && wasOpen.current) opener.current?.focus();
    wasOpen.current = !!open;
  }, [open]);

  function show(next: Item | 'new', button: HTMLButtonElement) {
    opener.current = button;
    setError('');
    setOpen(next);
    scrollTo(0, 0);
  }

  function close(message = '') {
    setOpen(null);
    setError(message);
    reload();
  }

  async function remove(item: Item) {
    if (!confirm(`Delete ${item.name}? Old orders keep its name and price.`)) return;
    setError('');
    try {
      await api(`items/${item.id}?version=${item.version}`, 'DELETE');
    } catch (e) {
      setError((e as Error).message);
    }
    reload();
  }

  return (
    <>
      {open && <ItemForm item={open === 'new' ? undefined : open} onClose={close} />}
      {/* Kept while the form is open, so the list is where it was afterwards */}
      <div hidden={!!open}>
        <button className="button" onClick={(e) => show('new', e.currentTarget)}>
          Add item
        </button>
        {error && <p role="alert">{error}</p>}
        {!loading && !items.length && !error && <p className="empty">The menu is empty. Add the first item.</p>}
        <ul className="list">
          {items.map((item) => (
            <li key={item.id} className="item">
              {item.imageVersion ? (
                <img src={picture(item)!} alt="" width="72" height="72" loading="lazy" />
              ) : (
                <span className="no-picture">No picture</span>
              )}
              <div>
                <h2>
                  {item.name} {item.nameAr && <span lang="ar">{item.nameAr}</span>}
                </h2>
                <p>
                  {groupNames[item.category]}, {item.priceCents ? money(item.priceCents) : 'price on request'}
                </p>
              </div>
              <div className="actions">
                <button
                  className="button soft"
                  aria-label={`Edit ${item.name}`}
                  onClick={(e) => show(item, e.currentTarget)}
                >
                  Edit
                </button>
                <button className="button quiet" aria-label={`Delete ${item.name}`} onClick={() => remove(item)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
        <Pages {...{ page, hasMore, setPage }} />
      </div>
    </>
  );
}
