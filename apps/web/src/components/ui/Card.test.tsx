import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { Card } from './Card';

it('uses a soft shadow by default', () => {
  render(<Card>one</Card>);
  const card = screen.getByText('one');
  expect(card.className).toContain('shadow-card');
  expect(card.className).toContain('rounded-[18px]');
});

it('can be outlined for white pages', () => {
  render(<Card variant="outlined">two</Card>);
  const card = screen.getByText('two');
  expect(card.className).toContain('border-line');
  expect(card.className).not.toContain('shadow-card');
});

it('passes through extra props and classes', () => {
  render(
    <Card data-testid="c" className="p-4">
      x
    </Card>,
  );
  expect(screen.getByTestId('c').className).toContain('p-4');
});
