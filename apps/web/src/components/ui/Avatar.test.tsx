import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { Avatar } from './Avatar';

it('shows the uppercase initial and is labelled with the name', () => {
  render(<Avatar name="jake S" />);
  const avatar = screen.getByRole('img', { name: 'jake S' });
  expect(avatar).toHaveTextContent('J');
});

it('supports sizes', () => {
  render(<Avatar name="Anna M" size="lg" />);
  expect(screen.getByRole('img').className).toContain('size-[92px]');
});
