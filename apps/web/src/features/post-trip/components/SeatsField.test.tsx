import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';

import { SeatsField } from './SeatsField';

function Harness({ start = 2 }: { start?: number }) {
  const [seats, setSeats] = useState(start);
  return <SeatsField value={seats} onChange={setSeats} />;
}

it('defaults to the given seats with the live hint', () => {
  render(<Harness />);
  expect(screen.getByText('You + 2 will be sitting in the cab')).toBeInTheDocument();
  expect(screen.getByText('Maximum 3 seats per cab.')).toBeInTheDocument();
});

it('updates the hint as seats change', async () => {
  render(<Harness />);
  await userEvent.click(screen.getByRole('button', { name: 'Increase seats' }));
  expect(screen.getByText('You + 3 will be sitting in the cab')).toBeInTheDocument();
});

it('stops at 1 and 3', async () => {
  render(<Harness start={3} />);
  expect(screen.getByRole('button', { name: 'Increase seats' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Decrease seats' }));
  await userEvent.click(screen.getByRole('button', { name: 'Decrease seats' }));
  expect(screen.getByRole('button', { name: 'Decrease seats' })).toBeDisabled();
  expect(screen.getByText('You + 1 will be sitting in the cab')).toBeInTheDocument();
});
