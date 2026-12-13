import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { page, pickPlace, renderPostTrip } from '../test-utils';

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
  const row = await screen.findByRole('button', { name: /Destination\s*Gokarna/, ...page });
  expect(row).toBeInTheDocument();
});

it('fills Starting from independently of Destination', async () => {
  const user = renderPostTrip();
  await pickPlace(user, 'Starting from', 'panjim', 'Panjim');
  expect(
    await screen.findByRole('button', { name: /Starting from\s*Panjim/, ...page }),
  ).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Destination', ...page })).toBeInTheDocument();
});

it('shows the chosen date on the Date row', async () => {
  const user = renderPostTrip();
  await user.click(screen.getByRole('button', { name: 'Date' }));
  const days = await screen.findAllByRole('button', { pressed: false, name: /^\w{3}, \d+ \w{3}$/ });
  const first = days.find((b) => !(b as HTMLButtonElement).disabled)!;
  await user.click(first);
  await user.click(screen.getByRole('button', { name: 'Done' }));
  const label = first.getAttribute('aria-label')!;
  expect(
    await screen.findByRole('button', { name: new RegExp(`Date\\s*${label}`), ...page }),
  ).toBeInTheDocument();
});

it('shows the chosen departure window on its row', async () => {
  const user = renderPostTrip();
  await user.click(screen.getByRole('button', { name: 'Departure time' }));
  await user.click(await screen.findByRole('button', { name: 'Done' }));
  expect(
    await screen.findByRole('button', { name: /Departure time\s*6:00 PM - 6:30 PM/, ...page }),
  ).toBeInTheDocument();
});

it('reopens the departure sheet on the saved time', async () => {
  const user = renderPostTrip();
  await user.click(screen.getByRole('button', { name: 'Departure time' }));
  await user.click(await screen.findByRole('button', { name: 'Increase hour' }));
  await user.click(screen.getByRole('button', { name: 'Done' }));
  await user.click(
    await screen.findByRole('button', { name: /Departure time\s*7:00 PM/, ...page }),
  );
  expect(await screen.findByTestId('preview')).toHaveTextContent('7:00 PM - 7:30 PM');
});
