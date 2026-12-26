import { FormEvent, useState } from 'react';
import { api } from '../api';
import { Field } from '../Field';
import { useLanguage } from '../language';
import { Photo } from '../Photo';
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
        <div className="story">
          <Photo name="kitchen" alt={t.home.kitchenPhoto} sizes="(min-width: 56rem) 32rem, 100vw" />
          <div>
            <h2>{t.about.promise}</h2>
            <p>{t.about.promiseText}</p>
            <h2>{t.about.who}</h2>
            <p>{t.about.whoText}</p>
          </div>
        </div>
      </div>
    </>
  );
}

function Write() {
  const { t, explain } = useLanguage();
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
        setError(explain((failure as Error).message));
      }
    });
  }

  return (
    <section aria-labelledby="write" className="write">
      <h2 id="write">{t.about.write}</h2>
      <p>{t.about.writeIntro}</p>
      <form onSubmit={send} onChange={() => setSent(false)}>
        <Field label={t.about.name} name="name" maxLength={100} autoComplete="name" required />
        <Field label={t.about.email} name="email" type="email" autoComplete="email" dir="ltr" required />
        <Field label={t.about.message} name="message" rows={4} minLength={5} maxLength={2000} required />
        {/* People never see this field. Spam robots fill it in */}
        <input name="website" className="trap" tabIndex={-1} aria-hidden="true" autoComplete="off" />
        <button className={sent ? 'button sent' : 'button'} disabled={busy}>
          {busy ? t.about.sending : sent ? t.about.sent : t.about.send}
        </button>
        <p role="status">{sent && t.about.thanks}</p>
        {error && <p role="alert">{error}</p>}
      </form>
    </section>
  );
}
