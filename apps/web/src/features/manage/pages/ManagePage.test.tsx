import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { Toaster } from '@/components/ui/Toaster';
import { overrides } from '@/mocks/state';

import { ManagePage } from './ManagePage';

function setup(path: string) {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  render(
    <QueryClientProvider client={client}>
      <Toaster />
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/trips/:tripId/manage" element={<ManagePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

it('shows the trip title and the pending count on the Requests tab', async () => {
  setup('/trips/trip-9/manage');
  expect(await screen.findByRole('tab', { name: 'Requests (2)' })).toHaveAttribute(
    'data-state',
    'active',
  );
  expect(screen.getByText(/Margao Food Trail \//)).toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: /^Accept/ })).toHaveLength(2);
});

it('lists travelling people and dropped out people on their own tabs', async () => {
  const user = setup('/trips/trip-9/manage');
  await user.click(await screen.findByRole('tab', { name: /Travelling \(1\)/ }));
  expect(await screen.findByText('Daniel R')).toBeInTheDocument();
  await user.click(screen.getByRole('tab', { name: /Dropped out \(1\)/ }));
  expect(await screen.findByText('Sarah K')).toBeInTheDocument();
});

it('opens the tab named in the link', async () => {
  setup('/trips/trip-9/manage?tab=dropped');
  expect(await screen.findByRole('tab', { name: /Dropped out/ })).toHaveAttribute(
    'data-state',
    'active',
  );
});

it('moves an accepted request out of the pending list', async () => {
  const user = setup('/trips/trip-9/manage');
  const accept = (await screen.findAllByRole('button', { name: /^Accept/ }))[0]!;
  await user.click(accept);
  await waitFor(() =>
    expect(screen.getByRole('tab', { name: 'Requests (1)' })).toBeInTheDocument(),
  );
});

it('blocks people who do not host the trip', async () => {
  setup('/trips/trip-1/manage');
  expect(await screen.findByText('Only the host can manage this trip')).toBeInTheDocument();
});

it('keeps the request pending and explains why when the trip is full', async () => {
  overrides.set('trip-9', { full: true });
  const user = setup('/trips/trip-9/manage');
  await user.click((await screen.findAllByRole('button', { name: /^Accept/ }))[0]!);
  expect(await screen.findByText(/This trip is full/)).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: 'Requests (2)' })).toBeInTheDocument();
});

it('lets the host close the trip from the header switch', async () => {
  const user = setup('/trips/trip-9/manage');
  const toggle = await screen.findByRole('switch', { name: 'Trip full' });
  expect(toggle).not.toBeChecked();
  await user.click(toggle);
  await waitFor(() => expect(screen.getByRole('switch', { name: 'Trip full' })).toBeChecked());
  expect(overrides.get('trip-9')?.full).toBe(true);
});

it('disables the switch when every seat is already taken', async () => {
  setup('/trips/trip-8/manage');
  const toggle = await screen.findByRole('switch', { name: 'Trip full' });
  expect(toggle).toBeChecked();
  expect(toggle).toBeDisabled();
  expect(screen.getByText('All seats are taken.')).toBeInTheDocument();
});
