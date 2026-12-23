import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';

import { useToggleSave, useTrip, useTrips } from './api';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>
);

async function load(filters: Parameters<typeof useTrips>[0]) {
  const { result } = renderHook(() => useTrips(filters), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  return result.current.data!;
}

it('returns all trips soonest first with travellers', async () => {
  const trips = await load({});
  expect(trips.length).toBeGreaterThan(5);
  const times = trips.map((t) => t.departs_at);
  expect(times).toEqual([...times].sort());
  expect(trips[0]!.travellers.length).toBeGreaterThan(0);
});

it('filters destination case-insensitively by substring', async () => {
  const trips = await load({ to: 'GOKARNA' });
  expect(trips.length).toBeGreaterThan(0);
  expect(trips.every((t) => t.to_place.name.toLowerCase().includes('gokarna'))).toBe(true);
});

it('treats Current location as no filter', async () => {
  expect((await load({ from: 'Current location' })).length).toBe((await load({})).length);
});

it('combines filters with AND', async () => {
  const trips = await load({ from: 'Panjim', to: 'Anjuna' });
  expect(trips.length).toBeGreaterThan(0);
  expect(trips.every((t) => t.from_place.name === 'Panjim' && t.to_place.name === 'Anjuna')).toBe(
    true,
  );
});

it('keeps trips within an hour of the departure time', async () => {
  const trips = await load({ timeMin: 360 });
  expect(trips.length).toBeGreaterThan(0);
  const all = await load({});
  expect(trips.length).toBeLessThan(all.length);
});

it('flags the signed-in users own trips and marks full ones', async () => {
  const trips = await load({});
  const own = trips.find((t) => t.is_host);
  expect(own?.host.name).toBe('Pranav Rathod');
  expect(own?.status).toBe('full');
  expect(
    trips
      .filter((t) => t.is_host)
      .map((t) => t.id)
      .sort(),
  ).toEqual(['trip-8', 'trip-9']);
});

it('loads one trip with the viewer flags', async () => {
  const { result } = renderHook(() => useTrip('trip-0'), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data).toMatchObject({
    title: 'Dudhsagar Falls Day Trip',
    is_host: false,
    is_traveller: true, // the sample data has an accepted request from the signed-in user
    my_request: { status: 'accepted' },
  });
  expect(result.current.data?.travellers.length).toBeGreaterThan(0);
});

it('marks a pending request and an own trip', async () => {
  const pending = renderHook(() => useTrip('trip-3'), { wrapper });
  await waitFor(() => expect(pending.result.current.isSuccess).toBe(true));
  expect(pending.result.current.data?.my_request?.status).toBe('pending');
  expect(pending.result.current.data?.is_traveller).toBe(false);

  const own = renderHook(() => useTrip('trip-8'), { wrapper });
  await waitFor(() => expect(own.result.current.isSuccess).toBe(true));
  expect(own.result.current.data?.is_host).toBe(true);
});

it('treats the empty 204 reply to save and unsave as success', async () => {
  const { result } = renderHook(() => useToggleSave(), { wrapper });
  await expect(
    act(() => result.current.mutateAsync({ id: 'trip-0', saved: true })),
  ).resolves.toBeUndefined();
  await expect(
    act(() => result.current.mutateAsync({ id: 'trip-0', saved: false })),
  ).resolves.toBeUndefined();
});
