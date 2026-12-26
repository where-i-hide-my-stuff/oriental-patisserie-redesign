import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { brand } from './brand';
import { categories, Item } from './item';
import { money } from './money';
import { smallPicture } from './picture';
import { texts } from './texts';
import { useBusy } from './useBusy';
import { usePages } from './usePages';

const groupNames = texts.en.menu.groups;

// The menu, for staff. Visitors see pages/Menu.tsx
export function Items() {
  const [editing, setEditing] = useState<Item | null>(null);
  const [error, setError] = useState('');
  const [busy, once] = useBusy();
  const { items, hasMore, page, setPage, reload } = usePages<Item>('items', setError);
  const nameField = useRef<HTMLInputElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);

  // The form is below the list, often off the screen: go there
  useEffect(() => {
    if (editing) nameField.current?.focus();
  }, [editing]);

  function edit(item: Item, button: HTMLButtonElement) {
    editButton.current = button;
    // A copy, so pressing Edit twice goes to the form again
    setEditing({ ...item });
  }

  function stopEditing() {
    setEditing(null);
    // Back to where the person was in the list
    editButton.current?.focus();
  }

  async function run(work: () => Promise<unknown>) {
    setError('');
    try {
      await work();
      reload();
    } catch (e) {
      const { message } = e as Error;
      setError(message);
      if (message.startsWith('Item was changed')) {
        setEditing(null);
        reload();
      }
    }
  }

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fields = new FormData(form);
    const { price, ...typed } = Object.fromEntries(fields);
    const item = { ...typed, priceCents: Math.round(Number(price) * 100) };
    once(() =>
      run(async () => {
        if (editing) {
          await api(`items/${editing.id}`, 'PATCH', { ...item, version: editing.version });
          stopEditing();
        } else {
          await api('items', 'POST', item);
          form.reset();
        }
      }),
    );
  }

  function setPicture(item: Item, e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    once(async () => {
      await run(async () => api(`items/${item.id}/image`, 'PUT', { data: await smallPicture(file) }));
      // So the same file can be chosen again
      input.value = '';
    });
  }

  function removePicture(item: Item) {
    if (confirm(`Remove the picture of ${item.name}?`)) once(() => run(() => api(`items/${item.id}/image`, 'DELETE')));
  }

  function remove(item: Item) {
    if (!confirm(`Delete ${item.name}?`)) return;
    run(async () => {
      await api(`items/${item.id}?version=${item.version}`, 'DELETE');
      if (editing?.id === item.id) setEditing(null);
    });
  }

  return (
    <section>
      <h2>Menu</h2>
      <ul>
        {items.map((item) => (
          <li key={item.id} className="item">
            {item.imageVersion ? (
              <img src={`/api/v1/items/${item.id}/image?v=${item.imageVersion}`} alt="" width="72" height="72" />
            ) : (
              <span className="no-picture">No picture</span>
            )}
            <div>
              <p>
                <strong>{item.name}</strong> {item.nameAr && <span lang="ar">({item.nameAr})</span>}
                <br />
                {groupNames[item.category]}, {item.priceCents ? money(item.priceCents) : 'price on request'}
              </p>
              <button aria-label={`Edit ${item.name}`} onClick={(e) => edit(item, e.currentTarget)}>
                Edit
              </button>
              <button aria-label={`Delete ${item.name}`} onClick={() => remove(item)}>
                Delete
              </button>
              {item.imageVersion && (
                <button disabled={busy} onClick={() => removePicture(item)}>
                  Remove picture
                </button>
              )}
              <label>
                {item.imageVersion ? 'Change picture' : 'Add a picture'}
                <input
                  type="file"
                  accept="image/*"
                  aria-label={`Picture of ${item.name}`}
                  disabled={busy}
                  onChange={(e) => setPicture(item, e)}
                />
              </label>
            </div>
          </li>
        ))}
      </ul>
      {page > 1 && <button onClick={() => setPage(page - 1)}>Previous</button>}{' '}
      {hasMore && <button onClick={() => setPage(page + 1)}>Next</button>}
      <h3>{editing ? `Edit ${editing.name}` : 'Add an item'}</h3>
      <form key={editing?.id ?? 'new'} onSubmit={save}>
        <label>
          Name in English
          <input ref={nameField} name="name" maxLength={100} required defaultValue={editing?.name} />
        </label>
        <label>
          Name in Arabic (optional)
          <input name="nameAr" lang="ar" dir="rtl" maxLength={100} defaultValue={editing?.nameAr ?? ''} />
        </label>
        <label>
          Group
          <select name="category" defaultValue={editing?.category ?? 'CAKE'}>
            {categories.map((category) => (
              <option key={category} value={category}>
                {groupNames[category]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Price ({brand.currency}). Write 0 for “price on request”
          <input
            name="price"
            type="number"
            step="0.01"
            onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
            min="0"
            max="10000000000"
            required
            defaultValue={editing ? editing.priceCents / 100 : ''}
          />
        </label>
        <label>
          Description in English (optional)
          <textarea name="description" rows={2} maxLength={500} defaultValue={editing?.description ?? ''} />
        </label>
        <label>
          Description in Arabic (optional)
          <textarea
            name="descriptionAr"
            lang="ar"
            dir="rtl"
            rows={2}
            maxLength={500}
            defaultValue={editing?.descriptionAr ?? ''}
          />
        </label>
        <button disabled={busy}>{editing ? 'Save' : 'Add item'}</button>
        {editing && (
          <button type="button" onClick={stopEditing}>
            Cancel
          </button>
        )}
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
