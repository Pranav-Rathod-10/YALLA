import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.doUnmock('./browser');
  vi.resetModules();
  vi.restoreAllMocks();
});

it('does not throw when the mock service worker fails to start', async () => {
  vi.doMock('./browser', () => ({
    worker: { start: () => Promise.reject(new Error('no service worker')) },
  }));
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { startMocking } = await import('./start');
  await expect(startMocking()).resolves.toBeUndefined();
  expect(warn).toHaveBeenCalled();
});

it('starts the worker when it can', async () => {
  const start = vi.fn().mockResolvedValue(undefined);
  vi.doMock('./browser', () => ({ worker: { start } }));
  const { startMocking } = await import('./start');
  await startMocking();
  expect(start).toHaveBeenCalledOnce();
});
