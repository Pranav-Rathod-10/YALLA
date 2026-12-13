import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';

import { TripDetailsPage } from './TripDetailsPage';

export function renderTrip(id: string) {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/trips/${id}`]}>
        <Routes>
          <Route path="/trips/:tripId" element={<TripDetailsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

it('shows the title, tag, date and route', async () => {
  renderTrip('trip-1');
  expect(
    await screen.findByRole('heading', { name: 'Gokarna Weekend Road Trip' }),
  ).toBeInTheDocument();
  expect(screen.getByText('Road trip')).toBeInTheDocument();
  expect(screen.getByText(/· 7:00 AM - 7:30 AM$/)).toBeInTheDocument();
  expect(screen.getByText('Margao to Gokarna')).toBeInTheDocument();
  expect(screen.getByText('Pickup: Margao railway station')).toBeInTheDocument();
});

it('shows a not found message for an unknown trip', async () => {
  renderTrip('nope');
  expect(await screen.findByText('Trip not found')).toBeInTheDocument();
});

it('toggles the bookmark', async () => {
  const user = renderTrip('trip-1');
  await user.click(await screen.findByRole('button', { name: 'Save trip' }));
  expect(await screen.findByRole('button', { name: 'Unsave trip' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Unsave trip' }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Save trip' })).toBeInTheDocument(),
  );
});
