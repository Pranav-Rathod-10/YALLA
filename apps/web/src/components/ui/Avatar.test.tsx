import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { Avatar } from './Avatar';

it('shows the uppercase initial and is labelled with the name', () => {
  render(<Avatar name="rohan S" />);
  const avatar = screen.getByRole('img', { name: 'rohan S' });
  expect(avatar).toHaveTextContent('R');
});

it('supports sizes', () => {
  render(<Avatar name="Aditi M" size="lg" />);
  expect(screen.getByRole('img').className).toContain('size-[92px]');
});
