import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { sessionStore, type Session } from './api';

type Auth = {
  ready: boolean;
  signedIn: boolean;
  setSession: (s: Session | null) => Promise<void>;
};
const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  const setSession = useCallback(
    async (session: Session | null) => {
      await sessionStore.set(session);
      // Never show one person's trips, requests or profile to the next one who signs in.
      queryClient.clear();
      setSignedIn(session !== null);
    },
    [queryClient],
  );

  useEffect(() => {
    sessionStore.onExpired(() => void setSession(null));
    void sessionStore.load().then((session) => {
      setSignedIn(session !== null);
      setReady(true);
    });
  }, [setSession]);

  return (
    <AuthContext.Provider value={{ ready, signedIn, setSession }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth outside AuthProvider');
  return auth;
}
