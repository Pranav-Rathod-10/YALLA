import { useEffect, useState, type ReactNode } from 'react';

import { Splash } from './Splash';

export const SPLASH_MS = 2200;

/** Shows the splash for about 2.2 s on launch (spec 7.1), then renders the app. */
export function SplashGate({ children }: { children: ReactNode }) {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setDone(true), SPLASH_MS);
    return () => window.clearTimeout(id);
  }, []);

  return done ? children : <Splash />;
}
