import { act, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { toast, Toaster } from './Toaster';

it('shows a toast message', async () => {
  render(<Toaster />);
  act(() => {
    toast('Link copied');
  });
  expect(await screen.findByText('Link copied')).toBeInTheDocument();
});
