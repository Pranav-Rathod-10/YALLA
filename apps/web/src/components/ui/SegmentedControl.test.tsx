import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';

import { SegmentedControl } from './SegmentedControl';

function Harness() {
  const [v, setV] = useState<'sent' | 'received'>('sent');
  return (
    <SegmentedControl
      label="Requests"
      value={v}
      onChange={setV}
      options={[
        { value: 'sent', label: 'Sent' },
        { value: 'received', label: 'Received' },
      ]}
    />
  );
}

it('marks the current option as selected', () => {
  render(<Harness />);
  expect(screen.getByRole('radio', { name: 'Sent' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Received' })).not.toBeChecked();
});

it('switches the selection when another option is tapped', async () => {
  render(<Harness />);
  await userEvent.click(screen.getByRole('radio', { name: 'Received' }));
  expect(screen.getByRole('radio', { name: 'Received' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Sent' })).not.toBeChecked();
});

it('is a labelled radio group', () => {
  render(<Harness />);
  expect(screen.getByRole('radiogroup', { name: 'Requests' })).toBeInTheDocument();
});
