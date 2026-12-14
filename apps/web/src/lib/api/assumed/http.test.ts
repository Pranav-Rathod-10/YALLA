import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';

import { server } from '@/mocks/server';

import { setTokenGetter } from '../client';
import { ApiError } from '../errors';
import { assumedRequest } from './http';

it('returns parsed JSON and sends query and bearer token', async () => {
  setTokenGetter(() => 'test-token');
  let seen: { auth: string | null; q: string | null } = { auth: null, q: null };
  server.use(
    http.get('*/v1/thing', ({ request }) => {
      seen = {
        auth: request.headers.get('Authorization'),
        q: new URL(request.url).searchParams.get('status'),
      };
      return HttpResponse.json({ ok: true });
    }),
  );
  const out = await assumedRequest<{ ok: boolean }>('GET', '/v1/thing', { query: { status: 'x' } });
  expect(out).toEqual({ ok: true });
  expect(seen).toEqual({ auth: 'Bearer test-token', q: 'x' });
  setTokenGetter(() => null);
});

it('sends a JSON body', async () => {
  let body: unknown;
  server.use(
    http.patch('*/v1/thing', async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({});
    }),
  );
  await assumedRequest('PATCH', '/v1/thing', { body: { full: true } });
  expect(body).toEqual({ full: true });
});

it('handles empty 204 responses', async () => {
  server.use(http.delete('*/v1/thing', () => new HttpResponse(null, { status: 204 })));
  expect(await assumedRequest('DELETE', '/v1/thing')).toBeNull();
});

it('throws an ApiError with the problem details', async () => {
  server.use(
    http.get('*/v1/thing', () =>
      HttpResponse.json({ code: 'trip_full', title: 'Trip is full', status: 409 }, { status: 409 }),
    ),
  );
  await expect(assumedRequest('GET', '/v1/thing')).rejects.toMatchObject({
    name: 'ApiError',
    status: 409,
    code: 'trip_full',
  });
  await expect(assumedRequest('GET', '/v1/thing')).rejects.toBeInstanceOf(ApiError);
});
