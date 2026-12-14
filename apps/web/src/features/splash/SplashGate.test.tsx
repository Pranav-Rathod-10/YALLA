import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { SPLASH_MS, SplashGate } from './SplashGate';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('shows the splash first, then the app after about 2.2 seconds', () => {
  render(
    <SplashGate>
      <p>home</p>
    </SplashGate>,
  );
  expect(screen.getByRole('status', { name: /loading yalla/i })).toBeInTheDocument();
  expect(screen.getByText('Yalla')).toBeInTheDocument();
  expect(screen.queryByText('home')).not.toBeInTheDocument();

  act(() => {
    vi.advanceTimersByTime(SPLASH_MS);
  });
  expect(screen.getByText('home')).toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});
