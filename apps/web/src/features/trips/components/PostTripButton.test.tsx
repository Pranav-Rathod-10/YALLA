import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';

import { PostTripButton } from './PostTripButton';

it('links to the Post a Trip screen', () => {
  render(
    <MemoryRouter>
      <PostTripButton />
    </MemoryRouter>,
  );
  expect(screen.getByRole('link', { name: /post a trip/i })).toHaveAttribute('href', '/post-trip');
});

it('floats above the tab bar', () => {
  render(
    <MemoryRouter>
      <PostTripButton />
    </MemoryRouter>,
  );
  expect(screen.getByRole('link').className).toContain('sticky');
});
