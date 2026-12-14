import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { AvatarStack } from './AvatarStack';

it('shows every person when there are four or fewer', () => {
  render(<AvatarStack names={['Rohan S', 'Aditi M']} />);
  expect(screen.getAllByRole('img')).toHaveLength(2);
});

it('stops at four avatars', () => {
  render(<AvatarStack names={['A', 'B', 'C', 'D', 'E', 'F']} />);
  expect(screen.getAllByRole('img').map((e) => e.textContent)).toEqual(['A', 'B', 'C', 'D']);
});

it('overlaps all but the first', () => {
  render(<AvatarStack names={['A', 'B']} />);
  const [first, second] = screen.getAllByRole('img');
  expect(first!.className).not.toContain('-ml-2');
  expect(second!.className).toContain('-ml-2');
});
