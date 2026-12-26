import { FormEvent, useState } from 'react';
import { api } from './api';
import { latinDigits } from './digits';
import { Field } from './Field';
import { useLanguage } from './language';
import { useBusy } from './useBusy';

const needsCode = 'Enter a new 6-digit code from your authenticator app';

// Signing in, making an account and asking for a new password. For customers and staff
export function SignIn({ notice = '', onDone }: { notice?: string; onDone: () => Promise<unknown> }) {
  const { t, explain } = useLanguage();
  const [mode, setMode] = useState<'in' | 'new' | 'forgot'>('in');
  const [askCode, setAskCode] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState(notice);
  const [busy, once] = useBusy();

  function change(next: typeof mode, message = '') {
    setMode(next);
    setAskCode(false);
    setError('');
    setInfo(message);
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (body.code) body.code = latinDigits(body.code).trim();
    once(async () => {
      setError('');
      setInfo('');
      try {
        if (mode === 'new') {
          await api('auth/register', 'POST', body);
          change('in', t.account.registered);
        } else if (mode === 'forgot') {
          await api('auth/forgot', 'POST', body);
          change('in', t.account.linkSent);
        } else {
          await api('auth/login', 'POST', body);
          await onDone();
        }
      } catch (failure) {
        const { message } = failure as Error;
        // The password was right. The first time this is a question, not a mistake
        if (message === needsCode && !askCode) setAskCode(true);
        else setError(explain(message));
      }
    });
  }

  const button = { in: t.account.signIn, new: t.account.register, forgot: t.account.sendLink }[mode];
  return (
    <div className="sign-in">
      {/* Above the form: it says what to do next */}
      <p role="status">{info}</p>
      <form onSubmit={submit}>
        <Field label={t.account.email} name="email" type="email" autoComplete="email" dir="ltr" required />
        {mode !== 'forgot' && (
          <Field
            key={mode}
            label={t.account.password}
            hint={mode === 'new' ? t.account.passwordHint : undefined}
            name="password"
            type="password"
            minLength={8}
            autoComplete={mode === 'new' ? 'new-password' : 'current-password'}
            dir="ltr"
            required
          />
        )}
        {askCode && (
          <Field
            label={t.account.code}
            hint={t.account.codeHint}
            name="code"
            autoComplete="one-time-code"
            dir="ltr"
            autoFocus
            required
          />
        )}
        {error && <p role="alert">{error}</p>}
        <button className="button" disabled={busy}>
          {button}
        </button>
      </form>
      <div className="others">
        {mode === 'in' ? (
          <>
            <button type="button" className="link" onClick={() => change('new')}>
              {t.account.register}
            </button>
            <button type="button" className="link" onClick={() => change('forgot')}>
              {t.account.forgot}
            </button>
          </>
        ) : (
          <button type="button" className="link" onClick={() => change('in')}>
            {t.account.haveAccount}
          </button>
        )}
      </div>
    </div>
  );
}
