import { env } from '@/lib/env';

/**
 * Starts the in-browser API mocks when mocking is on. If the service worker cannot start
 * (no HTTPS, blocked storage, private mode) the app still loads; API calls then fail visibly
 * instead of leaving a blank page.
 */
export async function startMocking(): Promise<void> {
  if (!env.apiMocking) return;
  try {
    const { worker } = await import('./browser');
    await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
  } catch (error) {
    console.warn('API mocking could not start; continuing without it.', error);
  }
}
