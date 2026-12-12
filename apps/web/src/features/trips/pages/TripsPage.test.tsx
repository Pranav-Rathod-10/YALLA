import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { server } from '@/mocks/server';

import { TripsPage } from './TripsPage';

function renderPage() {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <TripsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it('lists trips under the Explore all trips label', async () => {
  renderPage();
  expect(screen.getByRole('heading', { name: 'Explore all trips' })).toBeInTheDocument();
  expect(
    await screen.findByRole('heading', { name: 'Dudhsagar Falls Day Trip' }),
  ).toBeInTheDocument();
  expect(screen.getAllByRole('link').length).toBeGreaterThan(5);
});

it('shows a retry screen when loading fails', async () => {
  server.use(http.get('*/v1/trips', () => HttpResponse.json({ code: 'boom' }, { status: 500 })));
  renderPage();
  expect(await screen.findByText('Could not load trips')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
});
