import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it('sends the registered token as a bearer header', async () => {
  const fetchMock = vi.fn(async (req: Request) => {
    expect(req.headers.get('Authorization')).toBe('Bearer abc');
    return new Response(JSON.stringify([]), { headers: { 'content-type': 'application/json' } });
  });
  // The client captures global fetch when it is created, so stub before importing it.
  vi.stubGlobal('fetch', fetchMock);
  const { api, setTokenGetter } = await import('./client');
  setTokenGetter(() => 'abc');
  await api.GET('/v1/trips');
  expect(fetchMock).toHaveBeenCalledOnce();
});
