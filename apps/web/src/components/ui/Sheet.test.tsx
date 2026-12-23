import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';

import { Sheet } from './Sheet';

function Harness({ initial = false }: { initial?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <Sheet open={open} onOpenChange={setOpen} title="Select date">
        <p>sheet body</p>
      </Sheet>
    </>
  );
}

it('is hidden until opened', () => {
  render(<Harness />);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('opens with a title and its content', async () => {
  render(<Harness />);
  await userEvent.click(screen.getByRole('button', { name: 'Open' }));
  expect(await screen.findByRole('dialog', { name: 'Select date' })).toBeInTheDocument();
  expect(screen.getByText('sheet body')).toBeInTheDocument();
});

it('closes with the X button', async () => {
  render(<Harness initial />);
  await userEvent.click(await screen.findByRole('button', { name: 'Close' }));
  // Vaul unmounts after a CSS transition that jsdom never runs, so check the state flag.
  await waitFor(() =>
    expect(screen.getByRole('dialog', { hidden: true })).toHaveAttribute('data-state', 'closed'),
  );
});
