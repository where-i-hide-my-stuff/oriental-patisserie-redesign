import { FormEvent, useState } from 'react';
import { api } from '../api';
import { useLanguage } from '../language';
import { PageTop } from '../PageTop';
import { useBusy } from '../useBusy';
import { Visit } from '../Visit';

export function About() {
  const { t } = useLanguage();
  return (
    <>
      <PageTop heading={t.nav.about} text={t.about.intro} />
      <div className="wrap page about">
        <section aria-labelledby="visit" className="visit">
          <h2 id="visit">{t.about.visit}</h2>
          <Visit />
        </section>
        {/* The static version has no server to receive messages */}
        {import.meta.env.MODE !== 'static' && <Write />}
      </div>
    </>
  );
}

function Write() {
  const { t } = useLanguage();
  const [busy, once] = useBusy();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    once(async () => {
      setError('');
      try {
        await api('contact', 'POST', body);
        form.reset();
        setSent(true);
      } catch (failure) {
        setError((failure as Error).message);
      }
    });
  }

  return (
    <section aria-labelledby="write" className="write">
      <h2 id="write">{t.about.write}</h2>
      <p>{t.about.writeIntro}</p>
      <form onSubmit={send} onChange={() => setSent(false)}>
        <div className="field">
          <label htmlFor="contact-name">{t.about.name}</label>
          <input id="contact-name" name="name" maxLength={100} autoComplete="name" required />
        </div>
        <div className="field">
          <label htmlFor="contact-email">{t.about.email}</label>
          <input id="contact-email" name="email" type="email" autoComplete="email" dir="ltr" required />
        </div>
        <div className="field">
          <label htmlFor="contact-message">{t.about.message}</label>
          <textarea id="contact-message" name="message" rows={4} minLength={5} maxLength={2000} required />
        </div>
        {/* People never see this field. Spam robots fill it in */}
        <input name="website" className="trap" tabIndex={-1} aria-hidden="true" autoComplete="off" />
        <button className={sent ? 'button sent' : 'button'} disabled={busy}>
          {busy ? t.about.sending : sent ? t.about.sent : t.about.send}
        </button>
        <p role="status">{sent && t.about.thanks}</p>
        {error && (
          <p role="alert" dir="auto">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
