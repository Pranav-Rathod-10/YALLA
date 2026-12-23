import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { Providers } from './providers';
import { routes } from './router';

vi.mock('@clerk/react', () => ({
  useUser: () => ({ user: null }),
  useClerk: () => ({ signOut: async () => {} }),
}));

// Clerk needs a real key and network; the route table is tested without it.
vi.mock('@/features/auth/AuthProvider', async () => {
  const { Outlet } = await import('react-router');
  return { AuthProvider: () => <Outlet /> };
});

vi.mock('@/features/auth/RequireAuth', async () => {
  const { Outlet } = await import('react-router');
  return { RequireAuth: () => <Outlet /> };
});

// The splash delays rendering by ~2.2 s; skip it so these tests stay fast.
vi.mock('@/features/splash/SplashGate', () => ({
  SplashGate: ({ children }: { children: ReactNode }) => children,
}));

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
}

describe('route table', () => {
  it.each([
    ['/', 'Home'],
    ['/trips', 'Trips'],
    ['/trips/trip-1', 'Gokarna Weekend Road Trip'],
    ['/post-trip', 'Post a Trip'],
    ['/requests', 'Requests'],
    ['/social', 'Big concerts'],
    ['/alerts', 'Alerts'],
    ['/profile', 'Profile'],
  ])('%s renders %s', async (path, heading) => {
    renderAt(path);
    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it('shows the not found page for unknown paths', async () => {
    renderAt('/nope/nothing');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/');
  });
});
