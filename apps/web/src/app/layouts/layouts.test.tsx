import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { expect, it, vi } from 'vitest';

import { Providers } from '../providers';
import { StackLayout } from './StackLayout';
import { TabLayout } from './TabLayout';

vi.mock('@clerk/react', () => ({ useUser: () => ({ user: null }) }));

vi.mock('@/features/splash/SplashGate', () => ({
  SplashGate: ({ children }: { children: ReactNode }) => children,
}));

function renderRoutes(element: ReactNode, path: string) {
  const router = createMemoryRouter(
    [{ element, children: [{ path, element: <p>page body</p> }] }],
    { initialEntries: [path] },
  );
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
}

it('tab layout shows the header, page, and tab bar', async () => {
  renderRoutes(<TabLayout />, '/trips');
  expect(await screen.findByText('Hey Pranav!')).toBeInTheDocument();
  expect(await screen.findByText('Panjim, Goa')).toBeInTheDocument();
  expect(screen.getByText('page body')).toBeInTheDocument();
  expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
});

it('stack layout shows only the page, no header or tab bar', () => {
  renderRoutes(<StackLayout />, '/alerts');
  expect(screen.getByText('page body')).toBeInTheDocument();
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  expect(screen.queryByText(/^Hey /)).not.toBeInTheDocument();
});
