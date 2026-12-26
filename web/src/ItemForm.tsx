import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { brand } from './brand';
import { categories, Item, picture } from './item';
import { smallPicture } from './picture';
import { texts } from './texts';
import { useBusy } from './useBusy';

const groupNames = texts.en.menu.groups;

// Adds an item, or changes one. The picture is saved together with the rest
export function ItemForm({ item, onClose }: { item?: Item; onClose: (message?: string) => void }) {
  // What the server has. When only the picture fails, trying again must not add the item twice
  const [saved, setSaved] = useState(item);
  // undefined: as it was. null: remove it. Otherwise the new picture as base64
  const [photo, setPhoto] = useState<string | null | undefined>(undefined);
  const [error, setError] = useState('');
  const [busy, once] = useBusy();
  const nameField = useRef<HTMLInputElement>(null);
  useEffect(() => nameField.current?.focus(), []);

  const shown = photo ? `data:image/jpeg;base64,${photo}` : photo === null ? null : saved && picture(saved);

  async function choose(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setError('');
    try {
      setPhoto(await smallPicture(file));
    } catch (failure) {
      setError((failure as Error).message);
    }
    // So the same file can be chosen again
    input.value = '';
  }

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const { price, ...typed } = Object.fromEntries(new FormData(e.currentTarget));
    const body = { ...typed, priceCents: Math.round(Number(price) * 100) };
    once(async () => {
      setError('');
      try {
        const next = saved
          ? await api<Item>(`items/${saved.id}`, 'PATCH', { ...body, version: saved.version })
          : await api<Item>('items', 'POST', body);
        setSaved(next);
        if (photo) await api(`items/${next.id}/image`, 'PUT', { data: photo });
        if (photo === null && next.imageVersion) await api(`items/${next.id}/image`, 'DELETE');
        onClose();
      } catch (failure) {
        const { message } = failure as Error;
        // Someone else changed it: show the list with what is there now
        if (message.startsWith('Item was changed')) onClose(message);
        else setError(message);
      }
    });
  }

  return (
    <form className="item-form" onSubmit={save}>
      <h2>{item ? `Edit ${item.name}` : 'New item'}</h2>
      <div className="photo">
        {shown ? <img src={shown} alt="Picture of this item" /> : <span className="no-picture">No picture</span>}
        <div className="actions">
          <label className="button soft">
            {shown ? 'Change picture' : 'Add a picture'}
            <input type="file" accept="image/*" disabled={busy} onChange={choose} />
          </label>
          {shown && (
            <button type="button" className="button quiet" disabled={busy} onClick={() => setPhoto(null)}>
              Remove picture
            </button>
          )}
        </div>
      </div>
      <div className="two">
        <label className="field">
          Name in English
          <input ref={nameField} name="name" maxLength={100} required defaultValue={item?.name} />
        </label>
        <label className="field">
          Name in Arabic (optional)
          <input name="nameAr" lang="ar" dir="rtl" maxLength={100} defaultValue={item?.nameAr ?? ''} />
        </label>
        <label className="field">
          Group
          <select name="category" defaultValue={item?.category ?? 'CAKE'}>
            {categories.map((category) => (
              <option key={category} value={category}>
                {groupNames[category]}
              </option>
            ))}
          </select>
        </label>
        <div className="field">
          <label htmlFor="price">Price in {brand.currency}</label>
          <input
            id="price"
            name="price"
            type="number"
            inputMode="decimal"
            step="0.01"
            onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
            min="0"
            max="10000000000"
            required
            aria-describedby="price-hint"
            defaultValue={item ? item.priceCents / 100 : ''}
          />
          <small id="price-hint">0 is shown as “Price on request”.</small>
        </div>
        <label className="field">
          Description in English (optional)
          <textarea name="description" rows={3} maxLength={500} defaultValue={item?.description ?? ''} />
        </label>
        <label className="field">
          Description in Arabic (optional)
          <textarea
            name="descriptionAr"
            lang="ar"
            dir="rtl"
            rows={3}
            maxLength={500}
            defaultValue={item?.descriptionAr ?? ''}
          />
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button className="button" disabled={busy}>
          {busy ? 'Saving…' : saved ? 'Save' : 'Add to the menu'}
        </button>
        <button type="button" className="button quiet" disabled={busy} onClick={() => onClose()}>
          Cancel
        </button>
      </div>
    </form>
  );
}
