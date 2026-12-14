import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { Pill } from './Pill';

it('renders its text', () => {
  render(<Pill>Cost shared</Pill>);
  expect(screen.getByText('Cost shared')).toBeInTheDocument();
});

it.each([
  ['time', 'bg-time-pill'],
  ['female', 'bg-female-bg'],
  ['warn', 'bg-warn-fill'],
  ['tag', 'bg-surface-gray'],
] as const)('uses the %s tone colours', (tone, cls) => {
  render(<Pill tone={tone}>x</Pill>);
  expect(screen.getByText('x').className).toContain(cls);
});
