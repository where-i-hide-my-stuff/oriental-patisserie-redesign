import { useState } from 'react';
import { Pages } from './Pages';
import { usePages } from './usePages';

type Entry = {
  id: number;
  action: string;
  actorId: number;
  actorEmail: string | null;
  targetId: number;
  createdAt: string;
};

// What the server calls each action, in words. An action that is not here is shown as it is
const words: Record<string, (id: number) => string> = {
  login: () => 'signed in',
  'login.failed': () => 'typed a wrong password or code',
  'password.changed': () => 'changed their password',
  'password.reset': () => 'reset their password',
  'email.changed': () => 'changed their email',
  '2fa.enabled': () => 'turned on two-factor login',
  '2fa.disabled': () => 'turned off two-factor login',
  'account.deleted': () => 'deleted their account',
  'item.created': (id) => `added menu item #${id}`,
  'item.updated': (id) => `changed menu item #${id}`,
  'item.deleted': (id) => `deleted menu item #${id}`,
  'item.image': (id) => `changed the picture of menu item #${id}`,
  'item.image.deleted': (id) => `removed the picture of menu item #${id}`,
  'order.status=PAID': (id) => `marked order #${id} as paid`,
  'order.status=CANCELLED': (id) => `cancelled order #${id}`,
  'contact.deleted': (id) => `deleted message #${id}`,
};

function describe({ action, targetId }: Entry) {
  const [, role, blocked] = action.match(/^user\.changed role=(\w+) disabled=(\w+)$/) ?? [];
  if (role) return `changed person #${targetId}: ${role.toLowerCase()}${blocked === 'true' ? ', blocked' : ''}`;
  return Object.hasOwn(words, action) ? words[action](targetId) : `${action} #${targetId}`;
}

// Who did what, newest first
export function Activity() {
  const [error, setError] = useState('');
  const { items, hasMore, page, setPage } = usePages<Entry>('users/audit', setError);
  return (
    <>
      {error && <p role="alert">{error}</p>}
      <ul className="list log">
        {items.map((entry) => (
          <li key={entry.id}>
            <time dateTime={entry.createdAt}>
              {new Date(entry.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
            </time>
            <span>
              <strong>{entry.actorEmail ?? `Person #${entry.actorId}`}</strong> {describe(entry)}
            </span>
          </li>
        ))}
      </ul>
      <Pages {...{ page, hasMore, setPage }} back="Newer" next="Older" />
    </>
  );
}
