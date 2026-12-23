import { act, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ isLoaded: true, isSignedIn: true }));
vi.mock('@clerk/react', () => ({ useAuth: () => auth }));

import { AUTH_LOAD_TIMEOUT_MS, RequireAuth } from './RequireAuth';

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/sign-in', element: <p>sign in page</p> },
      { element: <RequireAuth />, children: [{ path: '/trips', element: <p>private trips</p> }] },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

afterEach(() => {
  auth.isLoaded = true;
  auth.isSignedIn = true;
});

it('shows the page to a signed-in user', () => {
  renderAt('/trips');
  expect(screen.getByText('private trips')).toBeInTheDocument();
});

it('redirects a signed-out user to /sign-in and remembers where they were going', () => {
  auth.isSignedIn = false;
  const router = renderAt('/trips?from=Baner');
  expect(screen.getByText('sign in page')).toBeInTheDocument();
  expect(new URLSearchParams(router.state.location.search).get('redirect_url')).toBe(
    '/trips?from=Baner',
  );
});

it('shows the splash while Clerk is still loading', () => {
  auth.isLoaded = false;
  auth.isSignedIn = false;
  renderAt('/trips');
  expect(screen.getByRole('status', { name: /loading yalla/i })).toBeInTheDocument();
  expect(screen.queryByText('sign in page')).not.toBeInTheDocument();
});

it('shows a retry screen instead of an endless splash when Clerk never loads', () => {
  vi.useFakeTimers();
  try {
    auth.isLoaded = false;
    auth.isSignedIn = false;
    renderAt('/trips');
    act(() => {
      vi.advanceTimersByTime(AUTH_LOAD_TIMEOUT_MS);
    });
    expect(screen.getByRole('alert')).toHaveTextContent("Can't reach sign-in");
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  } finally {
    vi.useRealTimers();
  }
});
