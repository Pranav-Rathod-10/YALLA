import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { KitPage } from './KitPage';

it('renders every kit section', () => {
  render(<KitPage />);
  expect(screen.getByRole('heading', { name: 'UI kit' })).toBeInTheDocument();
  for (const name of [
    'Buttons',
    'Chips',
    'Pills',
    'Avatars',
    'Card',
    'Controls',
    'Overlays',
    'Loading and empty',
  ]) {
    expect(screen.getByRole('heading', { name })).toBeInTheDocument();
  }
});

it('lets you try the controls', async () => {
  render(<KitPage />);
  await userEvent.click(screen.getByRole('button', { name: 'Increase seats' }));
  expect(screen.getByRole('status')).toHaveTextContent('3');
  await userEvent.click(screen.getByRole('button', { name: 'Clear Destination' }));
  expect(screen.queryByRole('button', { name: 'Clear Destination' })).not.toBeInTheDocument();
});
