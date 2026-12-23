import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { Toaster } from '@/components/ui/Toaster';
import { server } from '@/mocks/server';

import { AssistantsPage } from './AssistantsPage';
import { SavedPlacesPage } from './SavedPlacesPage';

function setup(page: ReactNode) {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  render(
    <QueryClientProvider client={client}>
      <Toaster />
      <MemoryRouter>{page}</MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

it('shows saved places, adds a named one and removes it', async () => {
  const user = setup(<SavedPlacesPage />);
  expect(await screen.findByRole('button', { name: /^Home\s*Panjim/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /^Work\s*Add a place/ })).toBeInTheDocument();

  await user.type(screen.getByRole('textbox', { name: 'Name of another place' }), 'Gym');
  await user.click(screen.getByRole('button', { name: 'Add' }));
  const sheet = await screen.findByRole('dialog', { name: 'Location' });
  await user.type(within(sheet).getByRole('textbox'), 'Vaga');
  await user.click(await within(sheet).findByRole('button', { name: /Vagator/ }));
  const remove = await screen.findByLabelText('Remove gym');

  await user.click(remove);
  await expect.poll(() => screen.queryByLabelText('Remove gym')).toBeNull();
});

it('shows what an assistant may do and did, and disconnects it', async () => {
  const user = setup(<AssistantsPage />);
  expect(await screen.findByRole('heading', { name: 'claude.ai' })).toBeInTheDocument();
  expect(screen.getByText('Can find rides, book and cancel.')).toBeInTheDocument();
  expect(screen.getByText('Booked or asked for a ride')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Disconnect' }));
  expect(await screen.findByText(/^Disconnected\./)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Allow again' }));
  expect(await screen.findByRole('button', { name: 'Disconnect' })).toBeInTheDocument();
});

it('explains the page when no assistant is connected', async () => {
  server.use(http.get('*/v1/me/agents', () => HttpResponse.json({ agents: [], actions: [] })));
  setup(<AssistantsPage />);
  expect(await screen.findByText('No assistants connected')).toBeInTheDocument();
});
