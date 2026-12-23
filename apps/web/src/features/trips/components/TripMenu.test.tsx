import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { Toaster } from '@/components/ui/Toaster';
import { downloadFile } from '@/lib/ics';
import { mockTrips } from '@/mocks/handlers/trips';
import { server } from '@/mocks/server';

import { useTrip } from '../api';
import { TripMenu } from './TripMenu';

vi.mock('@/lib/ics', async (original) => ({
  ...(await original<object>()),
  downloadFile: vi.fn(),
}));
afterEach(() => vi.clearAllMocks());

/** The menu as the trip page shows it: fed by the loaded trip. */
function LoadedMenu({ isHost, completed }: { isHost: boolean; completed: boolean }) {
  const { data } = useTrip('trip-9');
  if (!data) return null;
  return <TripMenu trip={{ ...data, is_host: isHost, status: completed ? 'completed' : 'open' }} />;
}

function setup(props: { isHost: boolean; completed: boolean }) {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={['/trips/trip-9']}>
        <Toaster />
        <Routes>
          <Route path="/trips/:tripId" element={<LoadedMenu {...props} />} />
          <Route path="/trips/:tripId/edit" element={<p>Edit screen</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

async function open(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: 'Trip actions' }));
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

it('puts the menu back and says so when muting fails', async () => {
  server.use(http.put('*/v1/trips/:id/mute', () => new HttpResponse(null, { status: 500 })));
  const user = setup({ isHost: false, completed: false });
  await open(user);
  await user.click(await screen.findByRole('menuitem', { name: 'Mute Notifications' }));
  expect(await screen.findByText('Could not change notifications. Try again.')).toBeInTheDocument();
  await open(user);
  expect(await screen.findByRole('menuitem', { name: 'Mute Notifications' })).toBeInTheDocument();
});

it('downloads a calendar file with the trip from Add to Calendar', async () => {
  const user = setup({ isHost: false, completed: false });
  await open(user);
  await user.click(await screen.findByRole('menuitem', { name: 'Add to Calendar' }));
  await waitFor(() => expect(downloadFile).toHaveBeenCalledOnce());
  const [name, type, content] = vi.mocked(downloadFile).mock.calls[0]!;
  expect([name, type]).toEqual(['yalla-trip.ics', 'text/calendar']);
  expect(content).toContain(`SUMMARY:${mockTrips().find((t) => t.id === 'trip-9')!.title}`);
});

it('opens the edit screen from Edit Trip Details', async () => {
  const user = setup({ isHost: true, completed: false });
  await open(user);
  await user.click(await screen.findByRole('menuitem', { name: 'Edit Trip Details' }));
  expect(await screen.findByText('Edit screen')).toBeInTheDocument();
});
