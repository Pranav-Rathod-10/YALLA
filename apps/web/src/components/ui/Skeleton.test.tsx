import { render } from '@testing-library/react';
import { expect, it } from 'vitest';

import { Skeleton } from './Skeleton';

it('is hidden from assistive tech and pulses', () => {
  const { container } = render(<Skeleton className="h-4 w-20" />);
  const el = container.firstElementChild!;
  expect(el).toHaveAttribute('aria-hidden', 'true');
  expect(el.className).toContain('animate-pulse');
  expect(el.className).toContain('h-4');
});
