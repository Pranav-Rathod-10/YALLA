import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';

import { Switch } from './Switch';

function Harness({ initial = false }: { initial?: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <Switch
      label="Females only"
      description="Only women can request."
      checked={on}
      onCheckedChange={setOn}
    />
  );
}

it('is labelled and starts off', () => {
  render(<Harness />);
  expect(screen.getByRole('switch', { name: 'Females only' })).not.toBeChecked();
  expect(screen.getByText('Only women can request.')).toBeInTheDocument();
});

it('toggles when tapped', async () => {
  render(<Harness />);
  await userEvent.click(screen.getByRole('switch'));
  expect(screen.getByRole('switch')).toBeChecked();
});

it('toggles when its label is tapped', async () => {
  render(<Harness initial />);
  await userEvent.click(screen.getByText('Females only'));
  expect(screen.getByRole('switch')).not.toBeChecked();
});
