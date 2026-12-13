import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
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

it('shows Decline and Accept only on pending received requests', async () => {
  const user = setup();
  await user.click(screen.getByRole('radio', { name: 'Received' }));
  const rows = await screen.findAllByRole('listitem');
  const pending = rows.filter((r) => within(r).queryByText('Pending'));
  const decided = rows.filter((r) => !within(r).queryByText('Pending'));
  expect(pending).toHaveLength(2);
  pending.forEach((r) => {
    expect(within(r).getByRole('button', { name: /^Accept/ })).toBeInTheDocument();
    expect(within(r).getByRole('button', { name: /^Decline/ })).toBeInTheDocument();
  });
  decided.forEach((r) => expect(within(r).queryByRole('button')).not.toBeInTheDocument());
});

it('accepts a request: the pill updates and the buttons disappear', async () => {
  const user = setup();
  await user.click(screen.getByRole('radio', { name: 'Received' }));
  const row = (await screen.findAllByRole('listitem')).find((r) =>
    within(r).queryByText('Pending'),
  )!;
  await user.click(within(row).getByRole('button', { name: /^Accept/ }));
  await waitFor(() => expect(within(row).getByText('Accepted')).toBeInTheDocument());
  expect(within(row).queryByRole('button')).not.toBeInTheDocument();
});

it('declines a request', async () => {
  const user = setup();
  await user.click(screen.getByRole('radio', { name: 'Received' }));
  const row = (await screen.findAllByRole('listitem')).find((r) =>
    within(r).queryByText('Pending'),
  )!;
  await user.click(within(row).getByRole('button', { name: /^Decline/ }));
  await waitFor(() => expect(within(row).getByText('Declined')).toBeInTheDocument());
});

it('rolls the pill back when the update fails', async () => {
  server.use(
    http.patch('*/v1/requests/:id', () => HttpResponse.json({ code: 'x' }, { status: 500 })),
  );
  const user = setup();
  await user.click(screen.getByRole('radio', { name: 'Received' }));
  const row = (await screen.findAllByRole('listitem')).find((r) =>
    within(r).queryByText('Pending'),
  )!;
  await user.click(within(row).getByRole('button', { name: /^Accept/ }));
  await waitFor(() => expect(within(row).getByText('Pending')).toBeInTheDocument());
  expect(within(row).getByRole('button', { name: /^Accept/ })).toBeInTheDocument();
});

it('keeps both pills when two requests are decided in a row', async () => {
  const user = setup();
  await user.click(screen.getByRole('radio', { name: 'Received' }));
  const pending = (await screen.findAllByRole('listitem')).filter((r) =>
    within(r).queryByText('Pending'),
  );
  await user.click(within(pending[0]!).getByRole('button', { name: /^Accept/ }));
  await user.click(within(pending[1]!).getByRole('button', { name: /^Decline/ }));
  await waitFor(() => {
    expect(within(pending[0]!).getByText('Accepted')).toBeInTheDocument();
    expect(within(pending[1]!).getByText('Declined')).toBeInTheDocument();
  });
});

it('only undoes the failed request, not one decided meanwhile', async () => {
  // The first decision fails once; the second falls through to the normal mock handler.
  server.use(
    http.patch('*/v1/requests/:id', () => HttpResponse.json({ code: 'x' }, { status: 500 }), {
      once: true,
    }),
  );
  const user = setup();
  await user.click(screen.getByRole('radio', { name: 'Received' }));
  const pending = (await screen.findAllByRole('listitem')).filter((r) =>
    within(r).queryByText('Pending'),
  );
  await user.click(within(pending[0]!).getByRole('button', { name: /^Accept/ }));
  await user.click(within(pending[1]!).getByRole('button', { name: /^Accept/ }));
  await waitFor(() => expect(within(pending[0]!).getByText('Pending')).toBeInTheDocument());
  expect(within(pending[1]!).getByText('Accepted')).toBeInTheDocument();
});

it('names each Accept and Decline button after the requester', async () => {
  const user = setup();
  await user.click(screen.getByRole('radio', { name: 'Received' }));
  expect(await screen.findByRole('button', { name: 'Accept Aditi M' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Decline Kabir J' })).toBeInTheDocument();
});

it('opens Manage for the trip when a received row is tapped', async () => {
  const user = setup();
  await user.click(screen.getByRole('radio', { name: 'Received' }));
  const rows = await screen.findAllByRole('listitem');
  const link = within(rows[0]!).getByRole('link');
  expect(link).toHaveAttribute('href', '/trips/trip-9/manage');
});

it('does not link sent rows anywhere', async () => {
  setup();
  const rows = await screen.findAllByRole('listitem');
  expect(within(rows[0]!).queryByRole('link')).not.toBeInTheDocument();
});
