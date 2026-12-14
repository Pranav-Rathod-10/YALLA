import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';

const clerkProps = vi.fn();
vi.mock('@clerk/react', () => ({
  ClerkProvider: (props: { children: ReactNode }) => {
    clerkProps(props);
    return <div data-testid="clerk">{props.children}</div>;
  },
}));

vi.mock('./TokenBridge', () => ({ TokenBridge: () => <span data-testid="bridge" /> }));

const envMock = vi.hoisted(() => ({ clerkPublishableKey: undefined as string | undefined }));
vi.mock('@/lib/env', () => ({ env: envMock }));

import { AuthProvider } from './AuthProvider';

function renderAuth() {
  const router = createMemoryRouter([
    { element: <AuthProvider />, children: [{ path: '/', element: <p>app</p> }] },
  ]);
  render(<RouterProvider router={router} />);
}

afterEach(() => {
  envMock.clerkPublishableKey = undefined;
  clerkProps.mockClear();
});

it('explains how to configure Clerk when the key is missing', () => {
  renderAuth();
  expect(screen.getByRole('heading', { name: 'Clerk is not configured' })).toBeInTheDocument();
  expect(screen.getByText(/VITE_CLERK_PUBLISHABLE_KEY/)).toBeInTheDocument();
  expect(screen.queryByText('app')).not.toBeInTheDocument();
});

it('wraps the app in ClerkProvider when a key is set', () => {
  envMock.clerkPublishableKey = 'pk_test_example';
  renderAuth();
  expect(screen.getByTestId('clerk')).toContainElement(screen.getByText('app'));
  expect(screen.getByTestId('bridge')).toBeInTheDocument();
  expect(clerkProps).toHaveBeenCalledWith(
    expect.objectContaining({
      publishableKey: 'pk_test_example',
      signInUrl: '/sign-in',
      signUpUrl: '/sign-up',
      afterSignOutUrl: '/sign-in',
      appearance: expect.objectContaining({
        variables: expect.objectContaining({ borderRadius: '14px' }),
      }),
    }),
  );
});
