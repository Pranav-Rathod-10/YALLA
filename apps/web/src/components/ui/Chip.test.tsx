import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Chip } from './Chip';

it('shows just the label and no clear button when empty', () => {
  render(<Chip label="Destination" onClear={() => {}} />);
  expect(screen.getByRole('button', { name: 'Destination' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /clear/i })).not.toBeInTheDocument();
});

it('opens when tapped', async () => {
  const onClick = vi.fn();
  render(<Chip label="Start point" onClick={onClick} />);
  await userEvent.click(screen.getByRole('button', { name: 'Start point' }));
  expect(onClick).toHaveBeenCalledOnce();
});

it('reads Label: value with a clear button once set', async () => {
  const onClear = vi.fn();
  render(<Chip label="Destination" value="Vagator" onClear={onClear} />);
  expect(screen.getByRole('button', { name: 'Destination: Vagator' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Clear Destination' }));
  expect(onClear).toHaveBeenCalledOnce();
});
