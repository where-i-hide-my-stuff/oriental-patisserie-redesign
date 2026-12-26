import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { api, signedOut, User } from './api';
import { brand } from './brand';

// Accounts need the server, so the static version has none
export const hasAccounts = () => import.meta.env.MODE !== 'static' && brand.onlineOrders;

type Account = {
  // undefined while the server is asked, null for a visitor
  user: User | null | undefined;
  ended: boolean;
  load: () => Promise<void>;
  signOut: () => Promise<void>;
};
const Context = createContext<Account>({
  user: null,
  ended: false,
  load: async () => {},
  signOut: async () => {},
});
export const useAccount = () => useContext(Context);

// Who is signed in, for the whole website
export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(hasAccounts() ? undefined : null);
  // The session ran out while the page was open
  const [ended, setEnded] = useState(false);

  const load = useCallback(async () => {
    setUser(await api<User>('auth/me'));
    setEnded(false);
  }, []);
  const signOut = useCallback(async () => {
    await api('auth/logout', 'POST', {});
    setUser(null);
  }, []);

  useEffect(() => {
    if (!hasAccounts()) return;
    const end = () => {
      setUser(null);
      setEnded(true);
    };
    window.addEventListener(signedOut, end);
    // The usual answer for a visitor is "not signed in"
    load().catch(() => setUser(null));
    return () => window.removeEventListener(signedOut, end);
  }, [load]);

  return <Context value={{ user, ended, load, signOut }}>{children}</Context>;
}
