import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { formatAlertDate } from '@/lib/format';
import { readAlerts } from '@/mocks/state';
import { server } from '@/mocks/server';

import { AlertsPage } from './AlertsPage';

function setup() {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/alerts']}>
        <Routes>
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="*" element={<Where />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

function Where() {
  return <p>{useLocation().pathname}</p>;
}

it('lists alerts newest first with the name in bold and a grey date', async () => {
  setup();
  expect(screen.getByRole('heading', { name: 'Alerts' })).toBeInTheDocument();
  const rows = await screen.findAllByRole('listitem');
  expect(rows).toHaveLength(7);
  const first = rows[0]!;
  expect(first).toHaveTextContent('Meera N requested to join your Margao Food Trail');
  expect(within(first).getByText('Meera N').tagName).toBe('STRONG');
  expect(within(first).getByText('Yesterday')).toBeInTheDocument();
  expect(within(first).getByRole('img', { name: 'Meera N' })).toHaveTextContent('M');
});

it('shows an empty state with no alerts', async () => {
  server.use(http.get('*/v1/me/alerts', () => HttpResponse.json([])));
  setup();
  expect(await screen.findByText('No alerts yet')).toBeInTheDocument();
});

it('offers retry when alerts fail to load', async () => {
  server.use(http.get('*/v1/me/alerts', () => HttpResponse.json({}, { status: 500 })));
  setup();
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
});

it('words older dates with an ordinal and the month', () => {
  const now = new Date(2026, 10, 25, 12);
  expect(formatAlertDate(new Date(2026, 10, 18, 9).toISOString(), now)).toBe('18th November');
  expect(formatAlertDate(new Date(2026, 10, 21, 9).toISOString(), now)).toBe('21st November');
  expect(formatAlertDate(new Date(2026, 10, 22, 9).toISOString(), now)).toBe('22nd November');
  expect(formatAlertDate(new Date(2026, 10, 3, 9).toISOString(), now)).toBe('3rd November');
  expect(formatAlertDate(new Date(2026, 10, 11, 9).toISOString(), now)).toBe('11th November');
  expect(formatAlertDate(new Date(2026, 10, 24, 9).toISOString(), now)).toBe('Yesterday');
});

it('marks alerts read after opening but keeps the new ones highlighted', async () => {
  setup();
  const rows = await screen.findAllByRole('listitem');
  expect(within(rows[0]!).getByText('(new)')).toBeInTheDocument();
  await waitFor(() => expect(readAlerts.size).toBe(7));
  // The refetch after marking read must not clear the highlight while the page is open.
  await waitFor(() => expect(screen.getAllByText('(new)')).toHaveLength(7));
});

it('does not call mark-read when everything is already read', async () => {
  let calls = 0;
  server.use(
    http.get('*/v1/me/alerts', () =>
      HttpResponse.json([
        {
          id: 'a1',
          actor: null,
          kind: 'new_trip',
          text: 'A new trip',
          trip_id: null,
          read_at: '2026-12-01T00:00:00Z',
          created_at: '2026-12-01T00:00:00Z',
        },
      ]),
    ),
    http.post('*/v1/me/alerts/read', () => {
      calls += 1;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  setup();
  await screen.findByText(/A new trip/);
  expect(calls).toBe(0);
  expect(screen.queryByText('(new)')).not.toBeInTheDocument();
});

it('opens Manage when a new-request alert is tapped', async () => {
  const user = setup();
  const rows = await screen.findAllByRole('listitem');
  await user.click(within(rows[0]!).getByRole('link'));
  expect(await screen.findByText('/trips/trip-9/manage')).toBeInTheDocument();
});

it('opens the trip when an accepted alert is tapped', async () => {
  const user = setup();
  const rows = await screen.findAllByRole('listitem');
  const accepted = rows.find((r) => r.textContent?.includes('accepted your request'))!;
  await user.click(within(accepted).getByRole('link'));
  // "Dudhsagar Falls Day Trip" is the first sample trip.
  expect(await screen.findByText('/trips/trip-0')).toBeInTheDocument();
});

it('leaves an alert without a trip as plain text', async () => {
  server.use(
    http.get('*/v1/me/alerts', () =>
      HttpResponse.json([
        {
          id: 'a1',
          actor: null,
          kind: 'new_trip',
          text: 'Welcome to Yalla',
          trip_id: null,
          read_at: null,
          created_at: '2026-12-01T00:00:00Z',
        },
      ]),
    ),
  );
  setup();
  const row = (await screen.findByText(/Welcome to Yalla/)).closest('li')!;
  expect(within(row).queryByRole('link')).not.toBeInTheDocument();
});
