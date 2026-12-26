import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { CrashScreen } from './CrashScreen';
import { LanguageProvider } from './language';
import { Site } from './Site';
import './styles.css';
import './staff.css';

// Loaded only when needed, so visitors download less
const Staff = lazy(() => import('./Staff').then(({ Staff }) => ({ default: Staff })));

// Links in emails open the home page with #verify=..., #reset=... or #email=...
const forStaff =
  import.meta.env.MODE !== 'static' &&
  (/^\/staff\/?$/.test(location.pathname) || /^#(verify|reset|email)=/.test(location.hash));

createRoot(document.getElementById('root')!).render(
  <CrashScreen>
    {forStaff ? (
      <Suspense fallback={<main className="staff">Loading...</main>}>
        <Staff />
      </Suspense>
    ) : (
      <LanguageProvider>
        <Site />
      </LanguageProvider>
    )}
  </CrashScreen>,
);
