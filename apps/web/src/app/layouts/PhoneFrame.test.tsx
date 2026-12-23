import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { expect, it, vi } from 'vitest';

import { PhoneFrame } from './PhoneFrame';

// The splash delays rendering by ~2.2 s; skip it so these tests stay fast.
vi.mock('@/features/splash/SplashGate', () => ({
  SplashGate: ({ children }: { children: ReactNode }) => children,
}));

it('wraps page content in a phone-width column', () => {
  const router = createMemoryRouter([
    { element: <PhoneFrame />, children: [{ path: '/', element: <p>inside</p> }] },
  ]);
  render(<RouterProvider router={router} />);
  const frame = screen.getByTestId('phone-frame');
  expect(frame).toContainElement(screen.getByText('inside'));
  expect(frame.className).toContain('max-w-[480px]');
});

it('centres the column at every width, not only on desktop', () => {
  const router = createMemoryRouter([
    { element: <PhoneFrame />, children: [{ path: '/', element: <p>inside</p> }] },
  ]);
  render(<RouterProvider router={router} />);
  const outer = screen.getByTestId('phone-frame').parentElement!;
  expect(outer.className).toContain('justify-center');
  expect(outer.className).not.toContain('md:');
});
