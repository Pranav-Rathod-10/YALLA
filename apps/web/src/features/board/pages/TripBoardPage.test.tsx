import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';

import { TripBoardPage } from './TripBoardPage';

export function renderBoard(id: string) {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/trips/${id}/board`]}>
        <Routes>
          <Route path="/trips/:tripId/board" element={<TripBoardPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it('shows the trip title, member count and messages grouped by day', async () => {
  renderBoard('trip-9');
  expect(await screen.findByRole('heading', { name: 'Margao Food Trail' })).toBeInTheDocument();
  expect(screen.getByText('2 Members')).toBeInTheDocument();
  const log = await screen.findByRole('log', { name: 'Messages' });
  expect(await within(log).findByText('Dev R joined.')).toBeInTheDocument();
  expect(within(log).getByText('Hi! Where exactly should we meet?')).toBeInTheDocument();
  expect(within(log).getByText('Yesterday')).toBeInTheDocument();
});

it('shows incoming bubbles with the sender name and outgoing ones without', async () => {
  renderBoard('trip-9');
  const incoming = (await screen.findByText('Perfect, see you there.')).closest('div')!;
  expect(incoming).toHaveTextContent('Dev R');
  const outgoing = screen.getByText(/Panjim bus stand, gate 2/).closest('div')!;
  expect(outgoing).not.toHaveTextContent('Pranav Rathod');
});

it('keeps visitors out of the board', async () => {
  renderBoard('trip-1');
  expect(await screen.findByText('Trip Board is for people on the trip')).toBeInTheDocument();
});
