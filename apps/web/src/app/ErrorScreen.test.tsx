import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { expect, it, vi } from 'vitest';

import { ErrorScreen } from './ErrorScreen';

function Boom(): never {
  throw new Error('crash');
}

function renderCrash() {
  const router = createMemoryRouter([
    { path: '/', element: <Boom />, errorElement: <ErrorScreen /> },
    { path: '/home', element: <p>home</p> },
  ]);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  render(<RouterProvider router={router} />);
}

it('replaces a crashed screen with a friendly message and no details', async () => {
  renderCrash();
  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  expect(screen.queryByText(/crash/)).not.toBeInTheDocument();
});

it('offers Try again and Go home', async () => {
  renderCrash();
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/');
});
