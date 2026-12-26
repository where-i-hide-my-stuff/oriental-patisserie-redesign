import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { Language, texts } from './texts';

const saved = 'language';

function firstLanguage(): Language {
  try {
    const choice = localStorage.getItem(saved);
    if (choice === 'en' || choice === 'ar') return choice;
  } catch {
    // Storage can be blocked: use the browser's language
  }
  return navigator.language.startsWith('ar') ? 'ar' : 'en';
}

const Context = createContext<{ language: Language; setLanguage: (next: Language) => void }>({
  language: 'en',
  setLanguage: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(firstLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    // The staff pages are in English only
    return () => {
      document.documentElement.lang = 'en';
      document.documentElement.dir = 'ltr';
    };
  }, [language]);

  function choose(next: Language) {
    setLanguage(next);
    try {
      localStorage.setItem(saved, next);
    } catch {
      // The choice then lasts until the page is closed
    }
  }

  return <Context value={{ language, setLanguage: choose }}>{children}</Context>;
}

export function useLanguage() {
  const { language, setLanguage } = useContext(Context);
  const t = texts[language];
  // The server answers in English
  const explain = (message: string) => t.account.errors[message] ?? (t.account.otherError || message);
  return { language, setLanguage, t, explain };
}
