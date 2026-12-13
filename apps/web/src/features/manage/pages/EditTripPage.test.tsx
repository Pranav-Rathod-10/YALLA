import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { Toaster } from '@/components/ui/Toaster';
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
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Margao Food Trail' })).toBeInTheDocument());
});

it('blocks people who do not host the trip', async () => {
  setup('trip-1');
  expect(await screen.findByText('You cannot edit this trip')).toBeInTheDocument();
});
