import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { Toaster } from '@/components/ui/Toaster';

import { TripMenu } from './TripMenu';

function setup(props: { isHost: boolean; completed: boolean }) {
  render(
    <>
      <Toaster />
      <TripMenu {...props} />
    </>,
  );
  return userEvent.setup();
}

async function open(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Trip actions' }));
}

it('offers calendar and mute to a traveller', async () => {
  const user = setup({ isHost: false, completed: false });
  await open(user);
  expect(await screen.findByRole('menuitem', { name: 'Add to Calendar' })).toBeInTheDocument();
  expect(screen.getByRole('menuitem', { name: 'Mute Notifications' })).toBeInTheDocument();
  expect(screen.queryByRole('menuitem', { name: 'Edit Trip Details' })).not.toBeInTheDocument();
});

it('adds Edit Trip Details for a host while the trip is not completed', async () => {
  const user = setup({ isHost: true, completed: false });
  await open(user);
  expect(await screen.findByRole('menuitem', { name: 'Edit Trip Details' })).toBeInTheDocument();
});

it('hides Edit Trip Details once the trip is completed', async () => {
  const user = setup({ isHost: true, completed: true });
  await open(user);
  await screen.findByRole('menuitem', { name: 'Add to Calendar' });
  expect(screen.queryByRole('menuitem', { name: 'Edit Trip Details' })).not.toBeInTheDocument();
});

it('toggles Mute to Unmute and shows a toast', async () => {
  const user = setup({ isHost: false, completed: false });
  await open(user);
  await user.click(await screen.findByRole('menuitem', { name: 'Mute Notifications' }));
  expect(await screen.findByText('Notifications muted')).toBeInTheDocument();
  await open(user);
  expect(await screen.findByRole('menuitem', { name: 'Unmute Notifications' })).toBeInTheDocument();
});

it('shows a toast when Add to Calendar is chosen', async () => {
  const user = setup({ isHost: false, completed: false });
  await open(user);
  await user.click(await screen.findByRole('menuitem', { name: 'Add to Calendar' }));
  expect(await screen.findByText('Added to your calendar')).toBeInTheDocument();
});
