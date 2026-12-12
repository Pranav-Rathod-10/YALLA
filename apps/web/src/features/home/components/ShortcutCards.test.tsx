import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';

import { ShortcutCards } from './ShortcutCards';

it('links each card to its destination', () => {
  render(
    <MemoryRouter>
      <ShortcutCards />
    </MemoryRouter>,
  );
  const hrefs = {
    Trips: '/trips',
    Requests: '/requests',
    'Post a trip': '/post-trip',
    Social: '/social',
  };
  for (const [title, href] of Object.entries(hrefs)) {
    expect(screen.getByRole('link', { name: new RegExp(title, 'i') })).toHaveAttribute(
      'href',
      href,
    );
  }
});

it('shows the spec taglines', () => {
  render(
    <MemoryRouter>
      <ShortcutCards />
    </MemoryRouter>,
  );
  expect(screen.getByText('Find trips. Join the ride')).toBeInTheDocument();
  expect(screen.getByText('Rides to big concerts.')).toBeInTheDocument();
});
