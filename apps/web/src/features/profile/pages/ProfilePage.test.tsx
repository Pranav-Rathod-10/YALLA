import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { expect, it, vi } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { Toaster } from '@/components/ui/Toaster';
import { me } from '@/mocks/data/users';
import { server } from '@/mocks/server';

const clerk = vi.hoisted(() => ({ signOut: vi.fn() }));
vi.mock('@clerk/react', () => ({
  useUser: () => ({ user: null }),
  useClerk: () => ({ signOut: clerk.signOut }),
}));

import { ProfilePage } from './ProfilePage';

function setup() {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  render(
    <QueryClientProvider client={client}>
      <Toaster />
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/sign-in" element={<p>Sign in page</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), client };
}

it('shows the stats card with name and last trip', async () => {
  setup();
  expect(await screen.findByText('Pranav Rathod')).toBeInTheDocument();
  const stats = screen.getByText('Trips').closest('dl')!;
  expect(stats).toHaveTextContent('12');
  expect(stats).toHaveTextContent('78');
  expect(stats).toHaveTextContent('4.8');
  expect(screen.getByText('Last trip on 14th November')).toBeInTheDocument();
});

it('shows About you with age, gender, home base and member since', async () => {
  setup();
  const about = (await screen.findByRole('heading', { name: 'About you' })).parentElement!;
  expect(about).toHaveTextContent('Age28');
  expect(about).toHaveTextContent('GenderMale');
  expect(about).toHaveTextContent('Home basePanjim');
  expect(about).toHaveTextContent('Member sinceMarch 2025');
});

it('lists the settings rows and the version', async () => {
  setup();
  const settings = (await screen.findByRole('heading', { name: 'Settings' })).parentElement!;
  for (const label of [
    'Edit profile',
    'Notifications',
    'Privacy and safety',
    'Language',
    'Help and support',
    'About',
  ]) {
    expect(
      within(settings).getByRole('button', { name: new RegExp(`^${label}`) }),
    ).toBeInTheDocument();
  }
  expect(within(settings).getByText('English')).toBeInTheDocument();
  expect(screen.getByText('Yalla v0.1')).toBeInTheDocument();
});

it('says a setting is not available yet when tapped', async () => {
  const { user } = setup();
  await user.click(await screen.findByRole('button', { name: /^Notifications/ }));
  expect(await screen.findByText('Notifications is not available yet')).toBeInTheDocument();
});

it('shows a dash for a missing rating and hides an unknown last trip', async () => {
  server.use(
    http.get('*/v1/me', () =>
      HttpResponse.json({ ...me, rating: null, last_trip_at: null, age: null }),
    ),
  );
  setup();
  const stats = (await screen.findByText('Rating')).closest('dl')!;
  expect(stats).toHaveTextContent('–');
  expect(screen.queryByText(/Last trip on/)).not.toBeInTheDocument();
});

it('logs out with Clerk, clears cached data and goes to sign in', async () => {
  clerk.signOut.mockResolvedValue(undefined);
  const { user, client } = setup();
  await screen.findByText('Pranav Rathod');
  expect(client.getQueryData(['me'])).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Log out' }));
  expect(clerk.signOut).toHaveBeenCalledTimes(1);
  expect(await screen.findByText('Sign in page')).toBeInTheDocument();
  expect(client.getQueryData(['me'])).toBeUndefined();
});

it('stays on the profile and says so when logging out fails', async () => {
  clerk.signOut.mockRejectedValue(new Error('offline'));
  const { user } = setup();
  await user.click(await screen.findByRole('button', { name: 'Log out' }));
  expect(await screen.findByText('Could not log out. Try again.')).toBeInTheDocument();
  expect(screen.queryByText('Sign in page')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Log out' })).toBeEnabled();
});
