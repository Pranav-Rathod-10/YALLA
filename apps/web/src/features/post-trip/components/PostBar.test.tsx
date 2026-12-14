import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { MISSING_MESSAGE, PostBar } from './PostBar';

it('hides the message until asked', () => {
  render(<PostBar showMissing={false} onPost={() => {}} />);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('shows the spec message above the button', () => {
  render(<PostBar showMissing onPost={() => {}} />);
  expect(screen.getByRole('alert')).toHaveTextContent(MISSING_MESSAGE);
  expect(MISSING_MESSAGE).toBe('Add destination, starting point, date and departure time to post.');
});

it('calls onPost when Post Trip is tapped, and not while busy', async () => {
  const onPost = vi.fn();
  const { rerender } = render(<PostBar showMissing={false} onPost={onPost} />);
  await userEvent.click(screen.getByRole('button', { name: 'Post Trip' }));
  expect(onPost).toHaveBeenCalledTimes(1);
  rerender(<PostBar showMissing={false} busy onPost={onPost} />);
  expect(screen.getByRole('button', { name: 'Post Trip' })).toBeDisabled();
});
