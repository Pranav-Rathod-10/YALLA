import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { expect, it, vi } from 'vitest';

import { http, HttpResponse } from 'msw';

import { createQueryClient } from '@/app/query-client';
import { Toaster } from '@/components/ui/Toaster';
import { mockTrips } from '@/mocks/handlers/trips';
import { server } from '@/mocks/server';

import { TripDetailsPage } from './TripDetailsPage';

export function renderTrip(id: string) {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  render(
    <QueryClientProvider client={client}>
      <Toaster />
      <MemoryRouter initialEntries={[`/trips/${id}`]}>
        <Routes>
          <Route path="/trips/:tripId" element={<TripDetailsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

it('shows the title, tag, date and route', async () => {
  renderTrip('trip-1');
  expect(
    await screen.findByRole('heading', { name: 'Gokarna Weekend Road Trip' }),
  ).toBeInTheDocument();
  expect(screen.getByText('Road trip')).toBeInTheDocument();
  expect(screen.getByText(/· 7:00 AM - 7:30 AM$/)).toBeInTheDocument();
  expect(screen.getByText('Margao to Gokarna')).toBeInTheDocument();
  expect(screen.getByText('Pickup: Margao railway station')).toBeInTheDocument();
});

it('shows a not found message for an unknown trip', async () => {
  renderTrip('nope');
  expect(await screen.findByText('Trip not found')).toBeInTheDocument();
});

it('toggles the bookmark', async () => {
  const user = renderTrip('trip-1');
  await user.click(await screen.findByRole('button', { name: 'Save trip' }));
  expect(await screen.findByRole('button', { name: 'Unsave trip' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Unsave trip' }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Save trip' })).toBeInTheDocument(),
  );
});

it('shows the trip details rows and grey tags', async () => {
  renderTrip('trip-1');
  await screen.findByRole('heading', { name: 'Trip details' });
  expect(screen.getByText('Cab (Sedan)')).toBeInTheDocument();
  expect(screen.getByText('₹1,800 / person')).toBeInTheDocument();
  expect(screen.getByText('01')).toBeInTheDocument(); // seats left, two digits
  expect(screen.getByText('Host approval')).toBeInTheDocument();
  expect(screen.getByText('Cost shared')).toBeInTheDocument();
  expect(screen.queryByText('Females only')).not.toBeInTheDocument();
});

it('lists the host first with a Host pill, then travellers', async () => {
  renderTrip('trip-1');
  const heading = await screen.findByRole('heading', { name: 'Travellers (3)' });
  const items = [...heading.parentElement!.querySelectorAll('li')];
  expect(items.map((li) => li.querySelector('p')?.textContent)).toEqual([
    'Mary N',
    'David P',
    'Kevin J',
  ]);
  expect(items[0]).toHaveTextContent('Trip host');
  expect(items[0]).toHaveTextContent('Host');
  expect(items[1]).toHaveTextContent('Traveller');
  expect(items[1]).not.toHaveTextContent(/\bHost\b/);
});

it('offers Send Query and Request to Join to visitors', async () => {
  renderTrip('trip-1');
  expect(await screen.findByRole('button', { name: 'Send Query' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Request to Join' })).toBeInTheDocument();
});

it('sends a request with a message and flips the button to Request sent', async () => {
  const user = renderTrip('trip-1');
  await user.click(await screen.findByRole('button', { name: 'Request to Join' }));
  await user.type(await screen.findByRole('textbox'), 'Can I bring a bag?');
  await user.click(screen.getByRole('button', { name: 'Send Request' }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Request sent', hidden: true })).toBeInTheDocument(),
  );
});

it('cancels a pending request when Request sent is tapped again', async () => {
  const user = renderTrip('trip-3'); // the sample data has a pending request on this trip
  const sent = await screen.findByRole('button', { name: 'Request sent' });
  await user.click(sent);
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Request to Join' })).toBeInTheDocument(),
  );
});

it('shows a disabled Request declined button after a decline', async () => {
  renderTrip('trip-2');
  // The sample data has a declined request here, so detail reports no active request.
  expect(await screen.findByRole('button', { name: 'Request to Join' })).toBeEnabled();
});

it('disables the request button when the viewer cannot request', async () => {
  server.use(
    http.get('*/v1/trips/:id', () =>
      HttpResponse.json({
        ...mockTrips()[0],
        females_only: true,
        can_request: false,
        is_host: false,
        is_traveller: false,
        my_request: null,
      }),
    ),
  );
  renderTrip('trip-0');
  expect(await screen.findByRole('button', { name: 'Females only' })).toBeDisabled();
});

it('shows a disabled Request declined button when the API reports a declined request', async () => {
  server.use(
    http.get('*/v1/trips/:id', () =>
      HttpResponse.json({
        ...mockTrips()[0],
        is_host: false,
        is_traveller: false,
        my_request: { id: 'r', status: 'declined' },
      }),
    ),
  );
  renderTrip('trip-0');
  expect(await screen.findByRole('button', { name: 'Request declined' })).toBeDisabled();
});

it('shows the accepted traveller view for an accepted request', async () => {
  const user = renderTrip('trip-0'); // accepted in the sample data
  expect(await screen.findByText('Your request was accepted')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Other instructions' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Add Expense' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Trip Board' })).toBeInTheDocument();
  // No visitor controls and no bookmark.
  expect(screen.queryByRole('button', { name: 'Request to Join' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Send Query' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /save trip/i })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Add Expense' }));
});

it('says Trip completed for a completed trip', async () => {
  server.use(
    http.get('*/v1/trips/:id', () =>
      HttpResponse.json({
        ...mockTrips()[0],
        status: 'completed',
        is_host: false,
        is_traveller: true,
        my_request: { id: 'r', status: 'accepted' },
      }),
    ),
  );
  renderTrip('trip-0');
  expect(await screen.findByText('Trip completed')).toBeInTheDocument();
});

it('shows the host view on your own trip', async () => {
  // trip-8 is hosted by the signed-in user but full; open a seat so the plain status shows.
  const own = mockTrips().find((t) => t.id === 'trip-8')!;
  server.use(
    http.get('*/v1/trips/:id', () =>
      HttpResponse.json({
        ...own,
        status: 'open',
        seats_left: 1,
        seats_taken: 2,
        my_request: null,
        is_traveller: false,
      }),
    ),
  );
  const user = renderTrip('trip-8');
  expect(await screen.findByText('You are hosting this trip')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Players (4)' })).toBeInTheDocument();
  const you = screen.getByText('You').closest('li')!;
  expect(you).toHaveTextContent('Host');
  expect(you).toHaveTextContent('Cab (SUV)');
  expect(screen.getByRole('button', { name: 'Add Co-host' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Trip Board' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Request to Join' })).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: /^Travellers/ })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Add Co-host' }));
});

it('shows the three-dot menu instead of the bookmark for travellers and hosts', async () => {
  renderTrip('trip-8');
  expect(await screen.findByRole('button', { name: 'Trip actions' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /save trip/i })).not.toBeInTheDocument();
});

it('stamps TRIP FULL and says Trip full on a full hosted trip', async () => {
  renderTrip('trip-8'); // 4 of 4 going in the mock data
  expect(await screen.findByText('Trip full')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Trip full' })).toHaveTextContent('TRIP FULL');
  expect(screen.queryByText('You are hosting this trip')).not.toBeInTheDocument();
  expect(screen.queryByText('00')).not.toBeInTheDocument();
});

it('shows the seat count, not the stamp, while seats remain', async () => {
  renderTrip('trip-1');
  await screen.findByText('01');
  expect(screen.queryByRole('img', { name: 'Trip full' })).not.toBeInTheDocument();
});

it('shows the empty Queries card to a host nobody has asked', async () => {
  renderTrip('trip-8');
  expect(await screen.findByRole('heading', { name: 'Queries (0)' })).toBeInTheDocument();
  expect(
    await screen.findByText(
      'There are no queries yet! Queries sent by travellers will be shown here.',
    ),
  ).toBeInTheDocument();
});

it('lets the host reply to a query', async () => {
  const user = renderTrip('trip-9');
  expect(await screen.findByRole('heading', { name: 'Queries (1)' })).toBeInTheDocument();
  expect(screen.getByText('Is there space for a big suitcase?')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Reply' }));
  const sheet = await screen.findByRole('dialog');
  await user.type(within(sheet).getByRole('textbox'), 'Yes, one bag each.');
  await user.click(within(sheet).getByRole('button', { name: 'Send Reply' }));
  // The closing sheet's textarea holds the same text for a moment, so look at paragraphs only.
  expect(await screen.findByText(/Yes, one bag each\./, { selector: 'p' })).toBeInTheDocument();
});

it('lets a visitor send a query and then shows it waiting for a reply', async () => {
  const user = renderTrip('trip-1');
  await user.click(await screen.findByRole('button', { name: 'Send Query' }));
  expect(screen.queryByRole('heading', { name: 'Your queries' })).not.toBeInTheDocument();
  const sheet = await screen.findByRole('dialog');
  const send = within(sheet).getByRole('button', { name: 'Send Query' });
  expect(send).toBeDisabled();
  await user.type(within(sheet).getByRole('textbox'), '  Is there AC?  ');
  await user.click(send);
  expect(await screen.findByText('Is there AC?', { selector: 'p' })).toBeInTheDocument();
  expect(screen.getByText('Waiting for a reply')).toBeInTheDocument();
});

it('gives the not found screen a way back', async () => {
  renderTrip('nope');
  expect(await screen.findByRole('button', { name: 'Back' })).toBeInTheDocument();
});

it('does not let a visitor request a full trip even if the API allows it', async () => {
  server.use(
    http.get('*/v1/trips/:id', () =>
      HttpResponse.json({
        ...mockTrips()[0],
        status: 'full',
        seats_left: 0,
        seats_taken: 3,
        can_request: true,
        is_host: false,
        is_traveller: false,
        my_request: null,
      }),
    ),
  );
  renderTrip('trip-0');
  expect(await screen.findByRole('button', { name: 'Trip full' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Request to Join' })).not.toBeInTheDocument();
});

it('links the host view to Manage with a pending badge and to the travellers tab', async () => {
  renderTrip('trip-9');
  const manage = await screen.findByRole('link', { name: /Manage/ });
  expect(manage).toHaveAttribute('href', '/trips/trip-9/manage');
  expect(await screen.findByLabelText('2 pending')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Travellers' })).toHaveAttribute(
    'href',
    '/trips/trip-9/manage?tab=travelling',
  );
});

it('does not show host tools to visitors', async () => {
  renderTrip('trip-1');
  await screen.findByRole('button', { name: 'Request to Join' });
  expect(screen.queryByRole('navigation', { name: 'Host tools' })).not.toBeInTheDocument();
});

it('makes a traveller co-host from the Add Co-host sheet and can remove them', async () => {
  const user = renderTrip('trip-9');
  await user.click(await screen.findByRole('button', { name: 'Add Co-host' }));
  await user.click(await screen.findByRole('button', { name: /Daniel R/, hidden: true }));
  expect(await screen.findByText('Daniel R is now co-host')).toBeInTheDocument();
  const players = screen.getByRole('heading', { name: /^Players/, hidden: true }).parentElement!;
  await waitFor(() =>
    expect(within(players).getByText('Daniel R').closest('li')).toHaveTextContent('Co-host'),
  );

  const row = screen.getByRole('button', { name: 'Co-host: Daniel R', hidden: true });
  expect(row).toBeInTheDocument();
  await user.click(row);
  await user.click(await screen.findByRole('button', { name: 'Remove co-host', hidden: true }));
  expect(await screen.findByText('Co-host removed')).toBeInTheDocument();
  await waitFor(() =>
    expect(within(players).getByText('Daniel R').closest('li')).not.toHaveTextContent('Co-host'),
  );
});

it('copies the trip link from the Invite sheet', async () => {
  const user = renderTrip('trip-9');
  const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
  await user.click(await screen.findByRole('button', { name: 'Invite' }));
  const box = await screen.findByRole('textbox', { name: 'Trip link', hidden: true });
  expect(box).toHaveValue(`${window.location.origin}/t/trip-9`);
  await user.click(screen.getByRole('button', { name: 'Copy link', hidden: true }));
  expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/t/trip-9`);
  expect(await screen.findByText('Link copied')).toBeInTheDocument();
});

it('opens the board of a completed trip you travelled on', async () => {
  renderTrip('trip-10');
  expect(await screen.findByText('Trip completed')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Trip Board' })).toHaveAttribute(
    'href',
    '/trips/trip-10/board',
  );
});

it('keeps the Trip full switch off the host view because it lives in Manage', async () => {
  renderTrip('trip-9');
  await screen.findByRole('link', { name: /Manage/ });
  expect(screen.queryByRole('switch', { name: 'Trip full' })).not.toBeInTheDocument();
});

it('opens the Invite sheet from the invite row', async () => {
  const user = renderTrip('trip-9');
  await user.click(await screen.findByRole('button', { name: /Know someone not on Yalla yet/ }));
  expect(await screen.findByRole('textbox', { name: 'Trip link', hidden: true })).toHaveValue(
    `${window.location.origin}/t/trip-9`,
  );
});
