import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { placeByName } from '@/mocks/data/places';
import { server } from '@/mocks/server';

import { useCreateTrip } from './api';
import { initialForm, toTripCreate } from '@yalla/shared';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>
);

const body = toTripCreate({
  ...initialForm(),
  to: placeByName('Gokarna'),
  from: placeByName('Panjim'),
  date: '2030-01-05',
  departure: { startMin: 1080, windowMin: 15 },
  femalesOnly: true,
})!;

it('creates a trip hosted by the user', async () => {
  const { result } = renderHook(() => useCreateTrip(), { wrapper });
  result.current.mutate(body);
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data).toMatchObject({
    title: 'Trip to Gokarna',
    is_host: true,
    females_only: true,
    window_minutes: 15,
    seats_left: 2,
  });
  expect(result.current.data?.departs_at).toBe('2030-01-05T12:30:00.000Z'); // 18:00 IST
});

it('reports a failure', async () => {
  server.use(http.post('*/v1/trips', () => HttpResponse.json({ code: 'boom' }, { status: 500 })));
  const { result } = renderHook(() => useCreateTrip(), { wrapper });
  result.current.mutate(body);
  await waitFor(() => expect(result.current.isError).toBe(true));
});
