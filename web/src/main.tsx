import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { CrashScreen } from './CrashScreen';
import { LanguageProvider } from './language';
import { Site } from './Site';
import './styles.css';
import './staff.css';

// Loaded only when needed, so visitors download less
const Staff = lazy(() => import('./Staff').then(({ Staff }) => ({ default: Staff })));

const forStaff = import.meta.env.MODE !== 'static' && /^\/staff\/?$/.test(location.pathname);

createRoot(document.getElementById('root')!).render(
  <CrashScreen>
    {forStaff ? (
      <Suspense fallback={<main className="staff" aria-busy="true" />}>
        <Staff />
      </Suspense>
    ) : (
      <LanguageProvider>
        <Site />
      </LanguageProvider>
    )}
  </CrashScreen>,
);
