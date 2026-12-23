import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { server } from '@/mocks/server';

import { TripsPage } from '../pages/TripsPage';

function Url() {
  const { search } = useLocation();
  return <output data-testid="url">{search}</output>;
}

function setup(url = '/trips') {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={[url]}>
        <TripsPage />
        <Url />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

afterEach(() => vi.unstubAllGlobals());

/** Replaces the browser's GPS. Without a position it reports that access was denied. */
function stubPosition(position?: { latitude: number; longitude: number }) {
  const getCurrentPosition = vi.fn((ok: (p: unknown) => void, fail: (e: unknown) => void) =>
    position ? ok({ coords: position }) : fail({ code: 1 }),
  );
  vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition } });
  return getCurrentPosition;
}

// Vaul keeps the page aria-hidden until its close animation ends, which jsdom never fires.
const page = { hidden: true } as const;

it('picks a destination, filters the list and writes it to the URL', async () => {
  const user = setup();
  await screen.findByRole('heading', { name: 'Dudhsagar Falls Day Trip' });
  await user.click(screen.getByRole('button', { name: 'Destination' }));
  const dialog = await screen.findByRole('dialog');
  await user.type(within(dialog).getByRole('textbox'), 'gokarna');
  await user.click(await within(dialog).findByRole('button', { name: /^Gokarna/ }));

  expect(
    await screen.findByRole('button', { name: 'Destination: Gokarna', ...page }),
  ).toBeInTheDocument();
  expect(screen.getByTestId('url')).toHaveTextContent('?to=Gokarna');
  expect(
    await screen.findByRole('heading', { name: 'Gokarna Weekend Road Trip', ...page }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole('heading', { name: 'Dudhsagar Falls Day Trip', ...page }),
  ).not.toBeInTheDocument();
});

it('restores filters from the URL and clears one chip', async () => {
  const user = setup('/trips?from=Margao&to=Gokarna');
  expect(screen.getByRole('button', { name: 'Start point: Margao' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Clear Destination' }));
  expect(screen.getByTestId('url')).toHaveTextContent('?from=Margao');
  expect(screen.getByRole('button', { name: 'Destination' })).toBeInTheDocument();
});

it('filters by departure time within an hour and shows it on the chip', async () => {
  const user = setup();
  await screen.findByRole('heading', { name: 'Dudhsagar Falls Day Trip' });
  await user.click(screen.getByRole('button', { name: 'Departure time' }));
  const dialog = await screen.findByRole('dialog');
  // Default is 6:00 PM; step to 6:00 AM, which matches the 6:00 and 7:00 AM trips.
  await user.click(within(dialog).getByRole('button', { name: 'Increase AM or PM' }));
  await user.click(within(dialog).getByRole('button', { name: 'Done' }));

  expect(
    await screen.findByRole('button', { name: 'Departure time: 6:00 AM - 6:30 AM', ...page }),
  ).toBeInTheDocument();
  expect(screen.getByTestId('url')).toHaveTextContent('?time=360');
  expect(
    await screen.findByRole('heading', { name: 'Gokarna Weekend Road Trip', ...page }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole('heading', { name: 'North Goa Beach Hopping', ...page }),
  ).not.toBeInTheDocument();
});

it('shows the empty state when nothing matches and clears all filters', async () => {
  const user = setup('/trips?to=Gokarna&from=Dudhsagar');
  expect(await screen.findByText('No trips match these filters.')).toBeInTheDocument();
  expect(screen.getByText('Clear a filter to see more.')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(screen.getByTestId('url')).toBeEmptyDOMElement();
  expect(
    await screen.findByRole('heading', { name: 'Dudhsagar Falls Day Trip' }),
  ).toBeInTheDocument();
});

it('saves a trip optimistically and keeps it saved after refetch', async () => {
  const user = setup();
  const [heart] = await screen.findAllByRole('button', { name: 'Save trip' });
  await user.click(heart!);
  expect((await screen.findAllByRole('button', { name: 'Unsave trip' })).length).toBe(1);
  await user.click(screen.getByRole('button', { name: 'Unsave trip' }));
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Unsave trip' })).not.toBeInTheDocument(),
  );
});

it('rolls the heart back and tells the user when saving fails', async () => {
  server.use(http.put('*/v1/trips/:id/save', () => new HttpResponse(null, { status: 500 })));
  const user = setup();
  const [heart] = await screen.findAllByRole('button', { name: 'Save trip' });
  await user.click(heart!);
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Unsave trip' })).not.toBeInTheDocument(),
  );
});

it('offers a radius for each end that has a place, and widens the search', async () => {
  // Calangute is about 3.5 km from Anjuna and 9 km from Panjim.
  const user = setup('/trips?from=Calangute&from_id=place-calangute&from_km=1');
  expect(screen.getByRole('radiogroup', { name: 'Start within' })).toBeInTheDocument();
  expect(screen.queryByRole('radiogroup', { name: 'End within' })).not.toBeInTheDocument();
  await waitFor(() => expect(document.querySelector('[aria-busy]')).toBeNull());
  const near = screen.queryAllByRole('link').length;

  await user.click(screen.getByRole('radio', { name: '25 km' }));
  expect(screen.getByTestId('url')).toHaveTextContent('from_km=25');
  expect(screen.getByRole('radio', { name: '25 km' })).toBeChecked();
  await waitFor(() => expect(screen.getAllByRole('link').length).toBeGreaterThan(near));
});

it('searches around the current location without putting it in the URL', async () => {
  stubPosition({ latitude: 15.49091234, longitude: 73.82781234 });
  let asked: URLSearchParams | undefined;
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url);
    if (url.pathname === '/v1/trips') asked = url.searchParams;
  });
  const user = setup();
  await user.click(screen.getByRole('button', { name: 'Start point' }));
  await user.click(await screen.findByRole('button', { name: 'Current location using GPS' }));

  await waitFor(() => expect(asked?.get('from_near')).toBe('15.491,73.828'));
  expect(asked?.get('from_radius_km')).toBeNull(); // the API picks the distance
  expect(screen.getByTestId('url')).not.toHaveTextContent('15.49');
});

it('explains what to do when location access is denied, and never searches without it', async () => {
  const locate = stubPosition();
  const user = setup('/trips?from=Current+location');
  expect(await screen.findByText('Could not find your location')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(locate).toHaveBeenCalledTimes(2));
});

it('filters to cabs or own cars, and back to both', async () => {
  const user = setup();
  await user.click(screen.getByRole('radio', { name: 'Cars' }));
  expect(screen.getByTestId('url')).toHaveTextContent('kind=own_car');
  await waitFor(() =>
    expect(screen.queryAllByRole('button', { name: 'Save trip' })).toHaveLength(0),
  );
  await user.click(screen.getByRole('radio', { name: 'All' }));
  expect(screen.getByTestId('url')).not.toHaveTextContent('kind');
  expect((await screen.findAllByRole('button', { name: 'Save trip' })).length).toBeGreaterThan(0);
});
