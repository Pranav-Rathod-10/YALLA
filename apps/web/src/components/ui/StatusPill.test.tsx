import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { StatusPill } from './StatusPill';

it.each([
  ['pending', 'Pending', 'bg-status-pending-bg'],
  ['accepted', 'Accepted', 'bg-status-accepted-bg'],
  ['declined', 'Declined', 'bg-status-declined-bg'],
  ['cancelled', 'Cancelled', 'bg-surface-gray'],
] as const)('%s shows "%s" in its colour', (status, label, cls) => {
  render(<StatusPill status={status} />);
  expect(screen.getByText(label).className).toContain(cls);
});
