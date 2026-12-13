import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';

import { PostTripPage } from './PostTripPage';

export function renderPostTrip() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter>
        <PostTripPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

export async function pickPlace(
  user: ReturnType<typeof userEvent.setup>,
  row: string,
  typed: string,
  name: string,
) {
  await user.click(screen.getByRole('button', { name: new RegExp(`^${row}`) }));
  const dialog = await screen.findByRole('dialog');
  await user.type(within(dialog).getByRole('textbox'), typed);
  await user.click(await within(dialog).findByRole('button', { name: new RegExp(`^${name}`) }));
}

// Vaul keeps the page aria-hidden until its close animation ends, which jsdom never fires.
export const page = { hidden: true } as const;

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
