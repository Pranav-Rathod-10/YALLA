import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { server } from '@/mocks/server';

import { SocialPage } from './SocialPage';

function setup() {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <SocialPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it('shows the heading, subtitle and a card per concert, soonest first', async () => {
  setup();
  expect(screen.getByRole('heading', { name: 'Big concerts' })).toBeInTheDocument();
  expect(
    screen.getByText('Tap a concert to find rides there or back home.'),
  ).toBeInTheDocument();
  const items = await screen.findAllByRole('listitem');
  expect(items).toHaveLength(3);
  expect(within(items[0]!).getByText('Sunset Beats Festival')).toBeInTheDocument();
  expect(within(items[0]!).getByText('Vagator')).toBeInTheDocument();
  expect(within(items[2]!).getByText('Candolim Live')).toBeInTheDocument();
});

it('shows an empty state with no concerts', async () => {
  server.use(http.get('*/v1/events', () => HttpResponse.json([])));
  setup();
  expect(await screen.findByText('No concerts yet')).toBeInTheDocument();
});

it('offers to retry when concerts fail to load', async () => {
  server.use(http.get('*/v1/events', () => HttpResponse.json({}, { status: 500 })));
  setup();
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
});
