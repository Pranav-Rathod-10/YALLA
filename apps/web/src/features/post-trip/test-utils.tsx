import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';

import { expect } from 'vitest';

import { createQueryClient } from '@/app/query-client';

import { TripsPage } from '@/features/trips/pages/TripsPage';

import { PostTripPage } from './pages/PostTripPage';

export function renderPostTrip() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={['/post-trip']}>
        <Routes>
          <Route path="/post-trip" element={<PostTripPage />} />
          <Route
            path="/trips"
            element={
              <>
                <p>Trips list</p>
                <TripsPage />
              </>
            }
          />
        </Routes>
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
  await clickRow(user, row);
  const dialog = await screen.findByRole('dialog');
  const box = within(dialog).getByRole('textbox');
  // jsdom never fires the close animation end, so the previous sheet's text can linger.
  await user.clear(box);
  await user.type(box, typed);
  await user.click(await within(dialog).findByRole('button', { name: new RegExp(`^${name}`) }));
}

// Vaul keeps the page aria-hidden until its close animation ends, which jsdom never fires.
export const page = { hidden: true } as const;

/**
 * Text of a form row (`Destination` + chosen value). Reads textContent because Vaul marks the
 * page aria-hidden while a sheet is open, which empties the row's accessible name.
 */
export async function rowText(label: string): Promise<string> {
  let text = '';
  await waitFor(() => {
    const row = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.trim().startsWith(label),
    );
    expect(row).toBeDefined();
    text = row!.textContent!.trim();
  });
  return text;
}

/** Waits until a row shows the expected value, e.g. `Destination` then `Gokarna`. */
export async function expectRow(label: string, value: string) {
  await waitFor(() => {
    const row = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.trim().startsWith(label),
    );
    expect(row?.textContent?.replace(label, '').trim()).toBe(value);
  });
}

/** Taps a form row by its label, even while Vaul still marks the page aria-hidden. */
export async function clickRow(user: ReturnType<typeof userEvent.setup>, label: string) {
  await waitFor(() => expect(findRow(label)).toBeDefined());
  await user.click(findRow(label)!);
}

function findRow(label: string) {
  return [...document.querySelectorAll('button')].find((b) =>
    b.textContent?.trim().startsWith(label),
  );
}

/** Fills destination, starting point, departure time and the first selectable date. */
export async function fillRequired(user: ReturnType<typeof userEvent.setup>) {
  await pickPlace(user, 'Destination', 'gokarna', 'Gokarna');
  await pickPlace(user, 'Starting from', 'panjim', 'Panjim');
  await clickRow(user, 'Departure time');
  await user.click(await screen.findByRole('button', { name: 'Done' }));
  await clickRow(user, 'Date');
  const days = await screen.findAllByRole('button', { name: /^\w{3}, \d+ \w{3}$/ });
  await user.click(days.find((b) => !(b as HTMLButtonElement).disabled)!);
  await user.click(screen.getByRole('button', { name: 'Done' }));
}
