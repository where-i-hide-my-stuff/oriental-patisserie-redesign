import { useState } from 'react';
import { api } from './api';
import { Pages } from './Pages';
import { usePages } from './usePages';

type Message = { id: number; name: string; email: string; message: string; createdAt: string };

// What visitors wrote in the contact form
export function Messages() {
  const [error, setError] = useState('');
  const { items, hasMore, page, setPage, reload, loading } = usePages<Message>('contact', setError);

  async function remove({ id, name }: Message) {
    if (!confirm(`Delete the message from ${name}?`)) return;
    setError('');
    try {
      await api(`contact/${id}`, 'DELETE');
    } catch (e) {
      setError((e as Error).message);
    }
    reload();
  }

  return (
    <>
      {error && <p role="alert">{error}</p>}
      {!loading && !items.length && !error && (
        <p className="empty">No messages. What people write on the contact page appears here.</p>
      )}
      <ul className="list">
        {items.map((message) => (
          <li key={message.id} className="message">
            <div className="from">
              <h2 dir="auto">{message.name}</h2>
              <time dateTime={message.createdAt}>
                {new Date(message.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
              </time>
            </div>
            <p dir="auto">{message.message}</p>
            <div className="actions">
              <a className="button soft" href={`mailto:${message.email}`}>
                Answer {message.email}
              </a>
              <button
                className="button quiet"
                aria-label={`Delete message from ${message.name}`}
                onClick={() => remove(message)}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
      <Pages {...{ page, hasMore, setPage }} back="Newer" next="Older" />
    </>
  );
}
