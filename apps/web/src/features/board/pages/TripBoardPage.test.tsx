import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { Toaster } from '@/components/ui/Toaster';
import { server } from '@/mocks/server';

import { TripBoardPage } from './TripBoardPage';

export function renderBoard(id: string) {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  render(
    <QueryClientProvider client={client}>
      <Toaster />
      <MemoryRouter initialEntries={[`/trips/${id}/board`]}>
        <Routes>
          <Route path="/trips/:tripId/board" element={<TripBoardPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

it('shows the trip title, member count and messages grouped by day', async () => {
  renderBoard('trip-9');
  expect(await screen.findByRole('heading', { name: 'Margao Food Trail' })).toBeInTheDocument();
  expect(screen.getByText('2 Members')).toBeInTheDocument();
  const log = await screen.findByRole('log', { name: 'Messages' });
  expect(await within(log).findByText('Daniel R joined.')).toBeInTheDocument();
  expect(within(log).getByText('Hi! Where exactly should we meet?')).toBeInTheDocument();
  expect(within(log).getByText('Yesterday')).toBeInTheDocument();
});

it('shows incoming bubbles with the sender name and outgoing ones without', async () => {
  renderBoard('trip-9');
  const incoming = (await screen.findByText('Perfect, see you there.')).closest('div')!;
  expect(incoming).toHaveTextContent('Daniel R');
  const outgoing = screen.getByText(/Panjim bus stand, gate 2/).closest('div')!;
  expect(outgoing).not.toHaveTextContent('John Miller');
});

it('keeps visitors out of the board', async () => {
  renderBoard('trip-1');
  expect(await screen.findByText('Trip Board is for people on the trip')).toBeInTheDocument();
});

it('disables Send until something is typed', async () => {
  const user = renderBoard('trip-9');
  const send = await screen.findByRole('button', { name: 'Send message' });
  expect(send).toBeDisabled();
  await user.type(screen.getByRole('textbox', { name: 'Message' }), '   ');
  expect(send).toBeDisabled();
  await user.type(screen.getByRole('textbox', { name: 'Message' }), 'hi');
  expect(send).toBeEnabled();
});

it('sends a message, clears the box and shows it as an outgoing bubble', async () => {
  const user = renderBoard('trip-9');
  const box = await screen.findByRole('textbox', { name: 'Message' });
  await user.type(box, '  Running 5 min late  {Enter}');
  expect(box).toHaveValue('');
  const bubble = await screen.findByText('Running 5 min late');
  expect(bubble.closest('div')).not.toHaveTextContent('John Miller');
  // It is stored, so a refetch keeps it exactly once.
  await waitFor(() => expect(screen.getAllByText('Running 5 min late')).toHaveLength(1));
});

it('puts the words back and says so when sending fails', async () => {
  server.use(
    http.post('*/v1/trips/:id/messages', () =>
      HttpResponse.json({ code: 'boom' }, { status: 500 }),
    ),
  );
  const user = renderBoard('trip-9');
  const box = await screen.findByRole('textbox', { name: 'Message' });
  await user.type(box, 'Hello?{Enter}');
  expect(await screen.findByText('Could not send your message. Try again.')).toBeInTheDocument();
  await waitFor(() => expect(box).toHaveValue('Hello?'));
  expect(screen.queryByText('Hello?', { selector: 'p' })).not.toBeInTheDocument();
});

it('freezes the board of a completed trip but keeps the messages readable', async () => {
  renderBoard('trip-10');
  expect(await screen.findByText('Channel is frozen')).toBeInTheDocument();
  expect(await screen.findByText('Thanks everyone, that was fun!')).toBeInTheDocument();
  const box = screen.getByRole('textbox', { name: 'Message' });
  expect(box).toBeDisabled();
  expect(box).toHaveAttribute('placeholder', 'Chat is unavailable in this channel');
  expect(screen.queryByRole('button', { name: 'Send message' })).not.toBeInTheDocument();
});

it('does not show the frozen banner on a live trip', async () => {
  renderBoard('trip-9');
  await screen.findByText('Perfect, see you there.');
  expect(screen.queryByText('Channel is frozen')).not.toBeInTheDocument();
});

it('tells the sender the chat is closed if the trip ended meanwhile', async () => {
  server.use(
    http.post('*/v1/trips/:id/messages', () =>
      HttpResponse.json({ code: 'trip_completed', title: 'Closed' }, { status: 409 }),
    ),
  );
  const user = renderBoard('trip-9');
  await user.type(await screen.findByRole('textbox', { name: 'Message' }), 'Hi{Enter}');
  expect(await screen.findByText('This trip is over, so the chat is closed.')).toBeInTheDocument();
});
