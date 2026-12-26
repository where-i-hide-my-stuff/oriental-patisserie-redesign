import { FormEvent, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { brand } from './brand';
import { Field } from './Field';
import { useBusy } from './useBusy';

type Props = { email: string; on: boolean; onChange: () => Promise<unknown> };

export function TwoFactor({ email, on, onChange }: Props) {
  const [secret, setSecret] = useState('');
  const [codes, setCodes] = useState<string[]>([]);
  const codeBox = useRef<HTMLDivElement>(null);
  // On a phone they would appear above the part of the page that is visible
  useEffect(() => {
    if (codes.length) codeBox.current?.scrollIntoView?.({ block: 'center' });
  }, [codes]);
  const [error, setError] = useState('');
  const [busy, once] = useBusy();

  function send<T>(e: FormEvent<HTMLFormElement>, path: string, done: (data: T) => unknown) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    once(async () => {
      setError('');
      try {
        const data = await api<T>(path, 'POST', body);
        form.reset();
        await done(data);
      } catch (err) {
        setError((err as Error).message);
      }
    });
  }

  const start = (e: FormEvent<HTMLFormElement>) =>
    send<{ secret: string }>(e, 'auth/2fa/setup', (data) => setSecret(data.secret));

  const turnOn = (e: FormEvent<HTMLFormElement>) =>
    send<{ codes: string[] }>(e, 'auth/2fa/enable', (data) => {
      // Shown first: the server gives the backup codes only once
      setCodes(data.codes);
      setSecret('');
      return onChange();
    });

  function turnOff(e: FormEvent<HTMLFormElement>) {
    if (!confirm('Turn off two-factor login? Your backup codes stop working.')) return e.preventDefault();
    send(e, 'auth/2fa/disable', () => {
      setCodes([]);
      return onChange();
    });
  }

  return (
    <section id="two-factor" tabIndex={-1}>
      <h2>Two-factor login</h2>
      {codes.length > 0 && (
        <div ref={codeBox} role="status" className="codes">
          <p>Save these backup codes now. They are shown only once, and each works once.</p>
          <code>{codes.join('\n')}</code>
        </div>
      )}
      {on ? (
        <>
          <p>It is on. To get new backup codes, turn it off and on again.</p>
          <form onSubmit={turnOff}>
            <Field label="Your password" name="password" type="password" autoComplete="current-password" required />
            <Field label="6-digit code or backup code" name="code" autoComplete="one-time-code" required />
            <button className="button soft" disabled={busy}>
              Turn off
            </button>
          </form>
        </>
      ) : (
        <>
          <p>
            It is off. When it is on, signing in also needs a code from an app on your phone, such as Google
            Authenticator. A stolen password is then not enough.
          </p>
          <form onSubmit={start}>
            <Field label="Your password" name="password" type="password" autoComplete="current-password" required />
            <button className="button" disabled={busy}>
              Get a key
            </button>
          </form>
          {secret && (
            <form onSubmit={turnOn}>
              <p>
                Add this key to the app (time-based): <code>{secret}</code>
              </p>
              <p>
                On this phone already?{' '}
                <a
                  href={`otpauth://totp/${encodeURIComponent(`${brand.name}:${email}`)}?secret=${secret}&issuer=${encodeURIComponent(brand.name)}`}
                >
                  Open the app with the key
                </a>
              </p>
              <Field
                label="6-digit code from the app"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
              />
              <button className="button" disabled={busy}>
                Turn on
              </button>
            </form>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
