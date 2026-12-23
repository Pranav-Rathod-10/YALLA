import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { DepartureSheet } from './DepartureSheet';

function setup(props: Partial<Parameters<typeof DepartureSheet>[0]> = {}) {
  const onDone = vi.fn();
  render(<DepartureSheet open onOpenChange={() => {}} onDone={onDone} {...props} />);
  return { onDone, user: userEvent.setup() };
}

it('defaults to 6:00 PM with the arrival preview', () => {
  setup();
  expect(screen.getByTestId('preview')).toHaveTextContent(
    'Travellers should arrive within 6:00 PM - 6:30 PM',
  );
  expect(screen.getByText('Maximum window is 30 minutes.')).toBeInTheDocument();
});

it('steps hour, minutes and AM/PM', async () => {
  const { user } = setup();
  await user.click(screen.getByRole('button', { name: 'Increase hour' }));
  await user.click(screen.getByRole('button', { name: 'Increase minutes' }));
  await user.click(screen.getByRole('button', { name: 'Decrease AM or PM' }));
  expect(screen.getByTestId('preview')).toHaveTextContent('7:05 AM - 7:35 AM');
});

it('wraps hours and minutes around', async () => {
  const { user } = setup({ initialStartMin: 12 * 60 });
  await user.click(screen.getByRole('button', { name: 'Increase hour' }));
  expect(screen.getByRole('status', { name: 'hour' })).toHaveTextContent('1');
  await user.click(screen.getByRole('button', { name: 'Decrease minutes' }));
  expect(screen.getByRole('status', { name: 'minutes' })).toHaveTextContent('55');
});

it('lets the window be 15 minutes', async () => {
  const { user } = setup();
  await user.click(screen.getByRole('radio', { name: '15 min' }));
  expect(screen.getByTestId('preview')).toHaveTextContent('6:00 PM - 6:15 PM');
});

it('returns start minute, window and text on Done', async () => {
  const { user, onDone } = setup();
  await user.click(screen.getByRole('button', { name: 'Done' }));
  expect(onDone).toHaveBeenCalledWith({ startMin: 1080, windowMin: 30, text: '6:00 PM - 6:30 PM' });
});

it('describes the filter and hides the window choice in filter mode', () => {
  setup({ mode: 'filter' });
  expect(screen.getByText('Filter by departure time')).toBeInTheDocument();
  expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
  expect(screen.getByTestId('preview')).toHaveTextContent(
    'Showing trips leaving within an hour of 6:00 PM - 6:30 PM',
  );
});

it('opens on the given window length', () => {
  setup({ initialWindowMin: 15 });
  expect(screen.getByRole('radio', { name: '15 min' })).toBeChecked();
  expect(screen.getByTestId('preview')).toHaveTextContent('6:00 PM - 6:15 PM');
});
