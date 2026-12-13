import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { expect, it, vi } from 'vitest';

import { a11yViolations } from '@/test/axe';

import { Providers } from './providers';
import { routes } from './router';

vi.mock('@clerk/react', () => ({
  useUser: () => ({ user: null }),
  useClerk: () => ({ signOut: async () => {} }),
}));
vi.mock('@/features/auth/AuthProvider', async () => {
  const { Outlet } = await import('react-router');
  return { AuthProvider: () => <Outlet /> };
});
vi.mock('@/features/auth/RequireAuth', async () => {
  const { Outlet } = await import('react-router');
  return { RequireAuth: () => <Outlet /> };
});
vi.mock('@/features/splash/SplashGate', () => ({
  SplashGate: ({ children }: { children: ReactNode }) => children,
}));

// Each screen once its data has loaded: [path, text that proves it has loaded].
const screens: [string, string | RegExp][] = [
  ['/', 'Yalla Picks'],
  ['/trips', 'Gokarna Weekend Road Trip'],
  ['/trips/trip-1', 'Request to Join'],
  ['/trips/trip-9', 'Manage'],
  ['/trips/trip-9/manage', /Requests \(2\)/],
  ['/trips/trip-9/edit', 'Update Trip'],
  ['/trips/trip-9/board', 'Perfect, see you there.'],
  ['/trips/trip-10/board', 'Channel is frozen'],
  ['/post-trip', 'Post Trip'],
  ['/requests', 'Sent'],
  ['/social', 'Sunset Beats Festival'],
  ['/alerts', /accepted your request/],
  ['/profile', 'Log out'],
];

it.each(screens)('%s has no automated accessibility violations', async (path, ready) => {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const { container } = render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  await screen.findAllByText(ready);
  expect(await a11yViolations(container)).toEqual([]);
});
