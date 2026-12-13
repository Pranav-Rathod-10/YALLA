import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { createQueryClient } from '@/app/query-client';

import { LocationSheet } from './LocationSheet';

function setup() {
  const onSelect = vi.fn();
  const onOpenChange = vi.fn();
  render(
    <QueryClientProvider client={createQueryClient()}>
      <LocationSheet open onOpenChange={onOpenChange} onSelect={onSelect} />
    </QueryClientProvider>,
  );
  return { onSelect, onOpenChange, user: userEvent.setup() };
}

it('shows nothing below the field until the user types', () => {
  setup();
  expect(screen.queryByText('Suggestions')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument();
});

it('lists suggestions with place name and address', async () => {
  const { user } = setup();
  await user.type(screen.getByRole('textbox'), 'cal');
  expect(await screen.findByRole('button', { name: /Calangute/ })).toBeInTheDocument();
  expect(screen.getByText('Suggestions')).toBeInTheDocument();
  expect(screen.getByText('Calangute, North Goa, Goa')).toBeInTheDocument();
});

it('shows the empty message when nothing matches', async () => {
  const { user } = setup();
  await user.type(screen.getByRole('textbox'), 'zzzz');
  expect(await screen.findByText('No matches. Try another place name.')).toBeInTheDocument();
});

it('clears the text with the clear button', async () => {
  const { user } = setup();
  const input = screen.getByRole('textbox');
  await user.type(input, 'pan');
  await user.click(screen.getByRole('button', { name: 'Clear' }));
  expect(input).toHaveValue('');
  expect(screen.queryByText('Suggestions')).not.toBeInTheDocument();
});

it('fills the value and closes when a suggestion is tapped', async () => {
  const { user, onSelect, onOpenChange } = setup();
  await user.type(screen.getByRole('textbox'), 'pan');
  await user.click(await screen.findByRole('button', { name: /Panjim/ }));
  expect(onSelect).toHaveBeenCalledWith('Panjim', expect.objectContaining({ name: 'Panjim' }));
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

it('offers current location and sets that value', async () => {
  const { user, onSelect, onOpenChange } = setup();
  await user.click(screen.getByRole('button', { name: 'Current location using GPS' }));
  expect(onSelect).toHaveBeenCalledWith('Current location', undefined);
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

it('hides Current location when the caller needs a real place', async () => {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <LocationSheet open onOpenChange={() => {}} onSelect={() => {}} allowCurrent={false} />
    </QueryClientProvider>,
  );
  await screen.findByRole('textbox', { name: 'Location' });
  expect(screen.queryByRole('button', { name: 'Current location using GPS' })).toBeNull();
});
