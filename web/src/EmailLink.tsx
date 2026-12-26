import { FormEvent, useState } from 'react';
import { api } from './api';
import { hasAccounts } from './useAccount';
import { Field } from './Field';
import { useLanguage } from './language';
import { PageTop } from './PageTop';
import { useBusy } from './useBusy';

const paths = { verify: 'auth/verify', reset: 'auth/reset', email: 'auth/email/confirm' };
export type EmailLinkType = keyof typeof paths;

// Links in emails open the home page with #verify=..., #reset=... or #email=...
export function findEmailLink() {
  const found = location.hash.match(/^#(verify|reset|email)=([\w-]+)$/);
  return found && { type: found[1] as EmailLinkType, token: found[2] };
}

export function EmailLink({ type, token }: { type: EmailLinkType; token: string }) {
  const { t } = useLanguage();
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, once] = useBusy();
  const page = t.account.links[type];
  const reset = type === 'reset';

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get('password'));
    once(async () => {
      setError('');
      try {
        await api(paths[type], 'POST', reset ? { token, newPassword: password } : { token, password });
        // The link works once: keep it out of the address and the history
        history.replaceState(null, '', '/');
        setDone(true);
      } catch (failure) {
        const { message } = failure as Error;
        setError(t.account.errors[message] ?? message);
      }
    });
  }

  return (
    <>
      <PageTop heading={page.heading} />
      <div className="wrap page narrow">
        {done ? (
          <>
            <p role="status">{page.done}</p>
            {/* A full load: the sessions from before the change have ended */}
            <a className="button" href={hasAccounts() ? '/account' : '/staff'}>
              {t.account.signIn}
            </a>
          </>
        ) : (
          <form onSubmit={submit}>
            <Field
              label={reset ? t.account.newPassword : t.account.password}
              hint={reset ? t.account.passwordHint : undefined}
              name="password"
              type="password"
              minLength={8}
              autoComplete={reset ? 'new-password' : 'current-password'}
              dir="ltr"
              required
            />
            {error && <p role="alert">{error}</p>}
            <button className="button" disabled={busy}>
              {page.button}
            </button>
          </form>
        )}
      </div>
    </>
  );
}
