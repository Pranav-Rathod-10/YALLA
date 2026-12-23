import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, it, vi } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { Toaster } from '@/components/ui/Toaster';
import type { TripDetailView } from '@/lib/api/types';
import { placeByName } from '@/mocks/data/places';
import { mockTrips } from '@/mocks/handlers/trips';
import { server } from '@/mocks/server';

import { RideCard } from './RideCard';

vi.mock('./RouteMap', () => ({ default: () => <div role="img" aria-label="Route map" /> }));

const soon = () => new Date(Date.now() + 10 * 60_000).toISOString();

function setup(patch: Partial<TripDetailView>) {
  const trip = { ...mockTrips().find((t) => t.id === 'trip-1')!, ...patch } as TripDetailView;
  const { container } = render(
    <QueryClientProvider client={createQueryClient()}>
      <Toaster />
      <RideCard trip={trip} />
    </QueryClientProvider>,
  );
  return container;
}

it('shows how long the ride takes, when it arrives, the checkpoints and the map', async () => {
  setup({
    ride_minutes: 50,
    distance_km: 21.3,
    checkpoints: [placeByName('Calangute'), placeByName('Anjuna')],
    route_polyline: '_p~iF~ps|U_ulLnnqC',
  });
  expect(screen.getByRole('heading', { name: 'About 50 min · 21.3 km' })).toBeInTheDocument();
  expect(screen.getByText(/^Arrives about/)).toBeInTheDocument();
  expect(screen.getByText(/Calangute, Anjuna/)).toBeInTheDocument();
  expect(await screen.findByRole('img', { name: 'Route map' })).toBeInTheDocument();
});

it('lets only the host start the ride', async () => {
  setup({ departs_at: soon() });
  expect(screen.queryByRole('button', { name: 'Start ride' })).not.toBeInTheDocument();
});

it('starts the ride for the host', async () => {
  const started = vi.fn();
  server.use(
    http.post('*/v1/trips/:id/start', () => {
      started();
      return HttpResponse.json(mockTrips()[0]);
    }),
  );
  setup({ departs_at: soon(), is_host: true });
  await userEvent.click(screen.getByRole('button', { name: 'Start ride' }));
  expect(await screen.findByText('Ride started')).toBeInTheDocument();
  await waitFor(() => expect(started).toHaveBeenCalledOnce());
});

it('shows nothing when there is no route, checkpoint or ride to start', () => {
  const container = setup({ ride_minutes: null, checkpoints: [], route_polyline: null });
  expect(container.querySelector('h2')).toBeNull();
});
