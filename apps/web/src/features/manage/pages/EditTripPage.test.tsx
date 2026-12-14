import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { Toaster } from '@/components/ui/Toaster';
import { server } from '@/mocks/server';
import { mockTrips } from '@/mocks/handlers/trips';
import { expectRow } from '@/features/post-trip/test-utils';
import { TripDetailsPage } from '@/features/trips/pages/TripDetailsPage';

import { EditTripPage } from './EditTripPage';

function setup(id: string) {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  render(
    <QueryClientProvider client={client}>
      <Toaster />
      <MemoryRouter initialEntries={[`/trips/${id}/edit`]}>
        <Routes>
          <Route path="/trips/:tripId/edit" element={<EditTripPage />} />
          <Route path="/trips/:tripId" element={<TripDetailsPage />} />
          <Route path="/trips" element={<p>Trips list</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

it('prefills the form from the trip', async () => {
  setup('trip-9');
  expect(await screen.findByRole('heading', { name: 'Edit Trip' })).toBeInTheDocument();
  await expectRow('Destination', 'Margao');
  await expectRow('Starting from', 'Panjim');
  await expectRow('Departure time', '10:00 AM - 10:30 AM');
  expect(screen.getByRole('button', { name: 'Update Trip' })).toBeInTheDocument();
});

it('saves changes, says Trip updated and returns to the trip', async () => {
  const user = setup('trip-9');
  await screen.findByRole('heading', { name: 'Edit Trip' });
  await user.click(screen.getByRole('button', { name: /^Increase/ }));
  await user.click(screen.getByRole('button', { name: 'Update Trip' }));
  expect(await screen.findByText('Trip updated')).toBeInTheDocument();
  await waitFor(() =>
    expect(screen.getByRole('heading', { name: 'Margao Food Trail' })).toBeInTheDocument(),
  );
});

it('blocks people who do not host the trip', async () => {
  setup('trip-1');
  expect(await screen.findByText('You cannot edit this trip')).toBeInTheDocument();
});

it('deletes the trip after confirming and returns to Trips', async () => {
  const user = setup('trip-9');
  await user.click(await screen.findByRole('button', { name: 'Delete Trip' }));
  expect(await screen.findByText('Delete this trip?')).toBeInTheDocument();
  const confirm = (await screen.findAllByRole('button', { name: 'Delete Trip', hidden: true })).at(
    -1,
  )!;
  await user.click(confirm);
  expect(await screen.findByText('Trips list')).toBeInTheDocument();
  expect(await screen.findByText('Trip deleted')).toBeInTheDocument();
  expect(mockTrips().some((t) => t.id === 'trip-9')).toBe(false);
});

it('keeps the trip when the host taps Keep trip', async () => {
  const user = setup('trip-9');
  await user.click(await screen.findByRole('button', { name: 'Delete Trip' }));
  await user.click(await screen.findByRole('button', { name: 'Keep trip', hidden: true }));
  expect(screen.queryByText('Trips list')).not.toBeInTheDocument();
});

it('shows the servers reason when an update is refused', async () => {
  server.use(
    http.patch('*/v1/trips/:id', () =>
      HttpResponse.json(
        { code: 'in_the_past', title: 'Invalid', detail: 'Departure cannot be in the past.' },
        { status: 422 },
      ),
    ),
  );
  const user = setup('trip-9');
  await screen.findByRole('heading', { name: 'Edit Trip' });
  await user.click(screen.getByRole('button', { name: 'Update Trip' }));
  expect(await screen.findByText('Departure cannot be in the past.')).toBeInTheDocument();
  // Toasts are global, so check we stayed on the form rather than looking for the success toast.
  expect(screen.getByRole('heading', { name: 'Edit Trip' })).toBeInTheDocument();
});
