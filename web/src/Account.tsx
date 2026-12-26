import { FormEvent, useState } from 'react';
import { api } from './api';
import { Field } from './Field';
import { Password } from './Password';
import { TwoFactor } from './TwoFactor';

type Props = { email: string; twoFactor: boolean; onTwoFactorChange: () => Promise<unknown> };

// The staff member's own account. Customers have pages/MyAccount.tsx
export function Account({ email, twoFactor, onTwoFactorChange }: Props) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function send(e: FormEvent<HTMLFormElement>, path: string, done: () => void) {
    e.preventDefault();
    const form = e.currentTarget;
    setMessage('');
    setError('');
    try {
      await api(path, 'POST', Object.fromEntries(new FormData(form)));
      form.reset();
      done();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="cards">
      <TwoFactor email={email} on={twoFactor} onChange={onTwoFactorChange} />
      <Password />
      <section>
        <h2>Email</h2>
        <p>You sign in with {email}.</p>
        <form onSubmit={(e) => send(e, 'auth/email', () => setMessage('Open the link we sent to the new address.'))}>
          <Field label="New email" name="newEmail" type="email" autoComplete="email" required />
          <Field label="Your password" name="password" type="password" autoComplete="current-password" required />
          <button className="button soft">Change email</button>
        </form>
        {message && <p role="status">{message}</p>}
      </section>
      <section>
        <h2>Your data</h2>
        <p>
          <a href="/api/v1/auth/export" download="my-data.json">
            Download my data
          </a>
        </p>
        <form
          onSubmit={(e) =>
            confirm('Delete your account permanently?')
              ? send(e, 'auth/delete', () => location.reload())
              : e.preventDefault()
          }
        >
          <Field label="Your password" name="password" type="password" autoComplete="current-password" required />
          <button className="button danger">Delete my account</button>
        </form>
      </section>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
