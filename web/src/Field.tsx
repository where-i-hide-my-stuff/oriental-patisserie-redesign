import { ComponentProps, useId, useRef, useState } from 'react';
import { useLanguage } from './language';

type Control = HTMLInputElement | HTMLTextAreaElement;
type Props = ComponentProps<'input'> & {
  label: string;
  hint?: string;
  // What to write instead, when the browser says the value is wrong
  wrong?: string;
  // Turns it into a field for longer text
  rows?: number;
};

// A text field with its label above it. It is checked when the person leaves it or sends the form,
// with our own message under it: the browser's messages are not in the language of the page
export function Field({ label, hint, wrong, rows, type = 'text', onChange, onBlur, ...rest }: Props) {
  const { t } = useLanguage();
  const made = useId();
  const id = rest.id ?? made;
  const [problem, setProblem] = useState<'' | 'missing' | 'short' | 'wrong'>('');
  const [shown, setShown] = useState(false);
  const typed = useRef(false);

  function check({ validity }: Control) {
    setProblem(validity.valid ? '' : validity.valueMissing ? 'missing' : validity.tooShort ? 'short' : 'wrong');
  }

  const secret = type === 'password' || type === 'email';
  const message = {
    '': '',
    missing: t.form.missing,
    short: t.form.short(rest.minLength ?? 0),
    wrong: wrong ?? (type === 'email' ? t.form.email : t.form.wrong),
  }[problem];
  const about = message ? `${id}-problem` : hint && `${id}-hint`;

  const control = {
    ...rest,
    ...(secret && { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false }),
    id,
    'aria-describedby': about,
    'aria-invalid': problem ? true : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      typed.current = true;
      setProblem('');
      onChange?.(e);
    },
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
      // Only passing by is not a mistake
      if (typed.current || e.currentTarget.value) check(e.currentTarget);
      onBlur?.(e);
    },
    onInvalid: (e: React.InvalidEvent<HTMLInputElement>) => {
      e.preventDefault();
      check(e.currentTarget);
      const first = e.currentTarget.form?.querySelector(':is(input, textarea, select):invalid');
      if (first === e.currentTarget) e.currentTarget.focus();
    },
  };

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {rows ? (
        <textarea {...(control as unknown as ComponentProps<'textarea'>)} rows={rows} />
      ) : type === 'password' ? (
        <div className="secret">
          <input {...control} type={shown ? 'text' : 'password'} />
          <button type="button" aria-label={t.form.showPassword} aria-pressed={shown} onClick={() => setShown(!shown)}>
            {shown ? t.form.hide : t.form.show}
          </button>
        </div>
      ) : (
        <input {...control} type={type} />
      )}
      {message ? (
        <small id={about} className="problem">
          {message}
        </small>
      ) : (
        hint && <small id={about}>{hint}</small>
      )}
    </div>
  );
}
