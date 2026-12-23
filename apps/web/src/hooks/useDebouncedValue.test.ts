import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { useDebouncedValue } from './useDebouncedValue';

afterEach(() => vi.useRealTimers());

it('only passes on a value once it has stopped changing', () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 250), {
    initialProps: { v: 'a' },
  });
  rerender({ v: 'ab' });
  rerender({ v: 'abc' });
  act(() => void vi.advanceTimersByTime(200));
  expect(result.current).toBe('a');
  act(() => void vi.advanceTimersByTime(60));
  expect(result.current).toBe('abc');
});
