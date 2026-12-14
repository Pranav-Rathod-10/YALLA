import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';

import { Stepper } from './Stepper';

function Harness({ start = 2 }: { start?: number }) {
  const [n, setN] = useState(start);
  return <Stepper label="seats" value={n} min={1} max={3} onChange={setN} />;
}

it('increments and decrements', async () => {
  render(<Harness />);
  await userEvent.click(screen.getByRole('button', { name: 'Increase seats' }));
  expect(screen.getByRole('status')).toHaveTextContent('3');
  await userEvent.click(screen.getByRole('button', { name: 'Decrease seats' }));
  expect(screen.getByRole('status')).toHaveTextContent('2');
});

it('clamps at the maximum of 3 seats', async () => {
  render(<Harness start={3} />);
  const plus = screen.getByRole('button', { name: 'Increase seats' });
  expect(plus).toBeDisabled();
  await userEvent.click(plus);
  expect(screen.getByRole('status')).toHaveTextContent('3');
});

it('clamps at the minimum of 1 seat', () => {
  render(<Harness start={1} />);
  expect(screen.getByRole('button', { name: 'Decrease seats' })).toBeDisabled();
});
