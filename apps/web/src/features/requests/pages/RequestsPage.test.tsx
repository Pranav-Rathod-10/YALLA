import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { server } from '@/mocks/server';

import { RequestsPage } from './RequestsPage';

function setup() {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <RequestsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

it('shows Sent first with the trip title, time and status pill', async () => {
  setup();
  expect(screen.getByRole('radio', { name: 'Sent' })).toBeChecked();
  const rows = await screen.findAllByRole('listitem');
  expect(rows).toHaveLength(3);
  // Newest first: the pending request (-1 day) comes before accepted (-2) and declined (-3).
  expect(within(rows[0]!).getByText('Pending')).toBeInTheDocument();
  expect(within(rows[1]!).getByText('Accepted')).toBeInTheDocument();
  expect(within(rows[2]!).getByText('Declined')).toBeInTheDocument();
  expect(within(rows[0]!).getByText(/Yesterday, /)).toBeInTheDocument();
});

it('switches to Received and words each row as wants to join', async () => {
  const user = setup();
  await user.click(screen.getByRole('radio', { name: 'Received' }));
  const rows = await screen.findAllByText(/wants to join/);
  expect(rows).toHaveLength(3);
  expect(rows[0]!.parentElement).toHaveTextContent(/\w+ \w wants to join .+/);
});

it('shows an empty state when there is nothing', async () => {
  server.use(http.get('*/v1/me/requests', () => HttpResponse.json([])));
  setup();
  expect(await screen.findByText('No requests sent')).toBeInTheDocument();
});

it('offers a retry when loading fails', async () => {
  server.use(http.get('*/v1/me/requests', () => HttpResponse.json({ code: 'x' }, { status: 500 })));
  setup();
  expect(await screen.findByText('Could not load requests')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
});
