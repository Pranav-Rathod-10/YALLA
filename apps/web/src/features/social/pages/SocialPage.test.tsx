import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { server } from '@/mocks/server';

import { SocialPage } from './SocialPage';

function setup(path = '/social') {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/social" element={<SocialPage />} />
          <Route path="/trips" element={<Where />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

function Where() {
  const { pathname, search } = useLocation();
  return <p>{pathname + search}</p>;
}

it('shows the heading, subtitle and a card per concert, soonest first', async () => {
  setup();
  expect(screen.getByRole('heading', { name: 'Big concerts' })).toBeInTheDocument();
  expect(screen.getByText('Tap a concert to find rides there or back home.')).toBeInTheDocument();
  const items = await screen.findAllByRole('listitem');
  expect(items).toHaveLength(3);
  expect(within(items[0]!).getByText('Sunset Beats Festival')).toBeInTheDocument();
  expect(within(items[0]!).getByText(/Vagator/)).toBeInTheDocument();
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

it('opens the ride sheet with both directions around the Home base', async () => {
  const user = setup();
  await user.click(await screen.findByRole('button', { name: /Sunset Beats Festival/ }));
  expect(await screen.findByText(/Find a ride:/)).toBeInTheDocument();
  expect(screen.getByText('Panjim to Vagator')).toBeInTheDocument();
  expect(screen.getByText('Vagator to Panjim')).toBeInTheDocument();
});

it('goes to Trips with Start point and Destination set and no time filter', async () => {
  const user = setup();
  await user.click(await screen.findByRole('button', { name: /Sunset Beats Festival/ }));
  await user.click(await screen.findByRole('button', { name: /Home → Concert/ }));
  expect(await screen.findByText('/trips?from=Panjim&to=Vagator')).toBeInTheDocument();
});

it('goes the other way for Concert to Home', async () => {
  const user = setup();
  await user.click(await screen.findByRole('button', { name: /Electro Dunes Night/ }));
  await user.click(await screen.findByRole('button', { name: /Concert → Home/ }));
  expect(await screen.findByText('/trips?from=Anjuna&to=Panjim')).toBeInTheDocument();
});

it('asks for a Home base when the profile has none', async () => {
  server.use(
    http.get('*/v1/me', () =>
      HttpResponse.json({ id: 'u', name: 'P', home_place_id: null, home_place: null }),
    ),
  );
  const user = setup();
  await user.click(await screen.findByRole('button', { name: /Sunset Beats Festival/ }));
  expect(await screen.findByText(/Set a Home base/)).toBeInTheDocument();
});

it('opens the concert from a shared link, and closing it stays closed', async () => {
  const { events } = await import('@/mocks/data/events');
  const user = setup(`/social?event=${events[0]!.id}`);
  const sheet = await screen.findByRole('dialog', { name: events[0]!.name });
  expect(within(sheet).getByRole('button', { name: 'Share this event' })).toBeInTheDocument();
  await user.keyboard('{Escape}');
  // jsdom never ends the closing animation, so check the state instead.
  await waitFor(() => expect(sheet).toHaveAttribute('data-state', 'closed'));
});
