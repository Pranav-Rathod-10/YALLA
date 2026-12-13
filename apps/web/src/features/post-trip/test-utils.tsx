import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

import { createQueryClient } from '@/app/query-client';

import { PostTripPage } from './pages/PostTripPage';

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
