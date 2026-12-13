import { useSyncExternalStore } from 'react';

const subscribe = (callback: () => void) => {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
};

/** Thin banner at the top of the app while the device has no connection (proposal 0002). */
export function OfflineBanner() {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  if (online) return null;
  return (
    <p
      role="status"
      className="bg-ink text-brand-ink sticky top-0 z-50 px-[18px] py-2 text-center text-sm font-medium"
    >
      You are offline. Some things may not load.
    </p>
  );
}
