import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';

import { routes } from './router';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
}

describe('route table', () => {
  it.each([
    ['/', 'Home'],
    ['/trips', 'Trips'],
    ['/trips/42', 'Trip details'],
    ['/post-trip', 'Post a Trip'],
    ['/requests', 'Requests'],
    ['/social', 'Social'],
    ['/alerts', 'Alerts'],
    ['/profile', 'Profile'],
  ])('%s renders %s', async (path, heading) => {
    renderAt(path);
    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
  });
});
