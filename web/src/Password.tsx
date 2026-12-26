import { FormEvent, useState } from 'react';
import { api } from './api';
import { Field } from './Field';

export function Password() {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setMessage('');
    setError('');
    api('auth/password', 'POST', Object.fromEntries(new FormData(form)))
      .then(() => {
        form.reset();
        setMessage('Password changed. Your other devices are signed out.');
      })
      .catch((failure: Error) => setError(failure.message));
  }

  return (
    <section>
      <h2>Password</h2>
      <form onSubmit={submit}>
        <Field
          label="Current password"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
        />
        <Field
          label="New password"
          hint="8 characters or more."
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <button className="button soft">Change password</button>
      </form>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
