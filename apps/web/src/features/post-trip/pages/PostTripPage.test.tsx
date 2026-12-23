import { screen, waitFor } from '@testing-library/react';
import { expect, it } from 'vitest';

import { http, HttpResponse } from 'msw';

import { server } from '@/mocks/server';

import { clickRow, expectRow, fillRequired, pickPlace, renderPostTrip } from '../test-utils';

it('shows a back button, the title and empty rows', () => {
  renderPostTrip();
  expect(screen.getByRole('heading', { name: 'Post a Trip' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Destination' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Starting from' })).toBeInTheDocument();
});

it('shows the chosen place under a small label', async () => {
  const user = renderPostTrip();
  await pickPlace(user, 'Destination', 'gokarna', 'Gokarna');
  await expectRow('Destination', 'Gokarna');
});

it('fills Starting from independently of Destination', async () => {
  const user = renderPostTrip();
  await pickPlace(user, 'Starting from', 'panjim', 'Panjim');
  await expectRow('Starting from', 'Panjim');
  await expectRow('Destination', '');
});

it('shows the chosen date on the Date row', async () => {
  const user = renderPostTrip();
  await user.click(screen.getByRole('button', { name: 'Date' }));
  const days = await screen.findAllByRole('button', { name: /^\w{3}, \d+ \w{3}$/ });
  const first = days.find((b) => !(b as HTMLButtonElement).disabled)!;
  const label = first.getAttribute('aria-label')!;
  await user.click(first);
  await user.click(screen.getByRole('button', { name: 'Done' }));
  await expectRow('Date', label);
});

it('shows the chosen departure window on its row', async () => {
  const user = renderPostTrip();
  await user.click(screen.getByRole('button', { name: 'Departure time' }));
  await user.click(await screen.findByRole('button', { name: 'Done' }));
  await expectRow('Departure time', '6:00 PM - 6:30 PM');
});

it('reopens the departure sheet on the saved time', async () => {
  const user = renderPostTrip();
  await user.click(screen.getByRole('button', { name: 'Departure time' }));
  await user.click(await screen.findByRole('button', { name: 'Increase hour' }));
  await user.click(screen.getByRole('button', { name: 'Done' }));
  await expectRow('Departure time', '7:00 PM - 7:30 PM');
  await user.click(
    [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.startsWith('Departure time'),
    )!,
  );
  expect(await screen.findByTestId('preview')).toHaveTextContent('7:00 PM - 7:30 PM');
});

it('shows the seats stepper on the page', async () => {
  const user = renderPostTrip();
  expect(screen.getByText('You + 2 will be sitting in the cab')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Decrease seats' }));
  expect(screen.getByText('You + 1 will be sitting in the cab')).toBeInTheDocument();
});

it('lets the host choose instant join and females only on the page', async () => {
  const user = renderPostTrip();
  await user.click(screen.getByRole('radio', { name: 'Instant join' }));
  await user.click(screen.getByRole('switch', { name: 'Females only' }));
  expect(screen.getByRole('radio', { name: 'Instant join' })).toBeChecked();
  expect(screen.getByRole('switch', { name: 'Females only' })).toBeChecked();
});

it('asks for the missing fields when Post Trip is tapped on an empty form', async () => {
  const user = renderPostTrip();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Post Trip' }));
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Add destination, starting point, date and departure time to post.',
  );
});

it('removes the message once everything required is filled', async () => {
  const user = renderPostTrip();
  await user.click(screen.getByRole('button', { name: 'Post Trip' }));
  await fillRequired(user);
  await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
});

it('posts the trip, goes to Trips and shows it in the list', async () => {
  const user = renderPostTrip();
  await fillRequired(user);
  await clickRow(user, 'Post Trip');
  await waitFor(() => expect(document.body.textContent).toContain('Trips list'), { timeout: 3000 });
  expect(await screen.findByRole('heading', { name: 'Trip to Gokarna' })).toBeInTheDocument();
});

it('stays on the form and keeps the data when posting fails', async () => {
  server.use(http.post('*/v1/trips', () => HttpResponse.json({ code: 'boom' }, { status: 500 })));
  const user = renderPostTrip();
  await fillRequired(user);
  await clickRow(user, 'Post Trip');
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Post Trip', hidden: true })).toBeEnabled(),
  );
  expect(screen.getByRole('heading', { name: 'Post a Trip', hidden: true })).toBeInTheDocument();
  await expectRow('Destination', 'Gokarna');
});

it('reopens the departure sheet with the 15 minute window that was chosen', async () => {
  const user = renderPostTrip();
  await user.click(screen.getByRole('button', { name: 'Departure time' }));
  await user.click(await screen.findByRole('radio', { name: '15 min' }));
  await user.click(screen.getByRole('button', { name: 'Done' }));
  await expectRow('Departure time', '6:00 PM - 6:15 PM');
  await clickRow(user, 'Departure time');
  expect(await screen.findByRole('radio', { name: '15 min' })).toBeChecked();
});

it('posts a ride in your own car with a price that follows the seats until you change it', async () => {
  let sent: Record<string, unknown> | undefined;
  server.events.on('request:start', async ({ request }) => {
    if (request.method === 'POST' && request.url.endsWith('/v1/trips')) {
      sent = (await request.clone().json()) as Record<string, unknown>;
    }
  });
  const user = renderPostTrip();
  await fillRequired(user);
  const hidden = { hidden: true };
  await user.click(screen.getByRole('radio', { name: 'My own car', ...hidden }));
  expect(screen.queryByRole('switch', { name: 'Share cost', ...hidden })).not.toBeInTheDocument();
  const price = screen.getByLabelText('Price per seat');
  await waitFor(() => expect(price).toHaveValue('160'));
  await user.click(screen.getByLabelText('Increase seats'));
  expect(screen.getByText('You + 3 will be sitting in the car')).toBeInTheDocument();
  await waitFor(() => expect(price).toHaveValue('140'));

  await user.clear(price);
  await user.type(price, '9x99');
  expect(price).toHaveValue('999');
  expect(price).toBeInvalid();
  expect(screen.getByText(/The most you can ask on this ride is ₹190/)).toBeInTheDocument();
  await user.clear(price);
  await user.click(screen.getByRole('button', { name: 'Post Trip', ...hidden }));
  expect(screen.getByText(/and a price to post/)).toBeInTheDocument();

  await user.type(price, '120');
  await user.type(screen.getByLabelText('Your car'), 'White Swift');
  await user.click(screen.getByRole('switch', { name: 'I can drive others', ...hidden }));
  await user.click(screen.getByRole('button', { name: 'Post Trip', ...hidden }));
  await waitFor(() =>
    expect(sent).toMatchObject({
      ride_type: 'own_car',
      cost_per_person: 120,
      passenger_seats: 3,
      vehicle: 'White Swift',
      car_confirmed: true,
    }),
  );
});

it('goes back to 3 seats when switching from a car to a cab', async () => {
  const user = renderPostTrip();
  await user.click(screen.getByRole('radio', { name: 'My own car' }));
  for (let i = 0; i < 4; i++)
    await user.click(screen.getByRole('button', { name: 'Increase seats' }));
  expect(screen.getByText('You + 6 will be sitting in the car')).toBeInTheDocument();
  await user.click(screen.getByRole('radio', { name: 'Share a cab' }));
  expect(screen.getByText('You + 3 will be sitting in the cab')).toBeInTheDocument();
});
