import { Outlet } from 'react-router';

/** Full-screen stack screens: no header or tab bar here, each screen brings its own top bar. */
export function StackLayout() {
  return (
    <main className="min-h-dvh pb-[env(safe-area-inset-bottom)]">
      <Outlet />
    </main>
  );
}
