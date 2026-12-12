import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';

import { usePlaceSearch } from './api';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>
);

it('does not fetch until there is text', () => {
  const { result } = renderHook(() => usePlaceSearch('  '), { wrapper });
  expect(result.current.fetchStatus).toBe('idle');
  expect(result.current.data).toBeUndefined();
});

it('ranks prefix matches before other matches', async () => {
  const { result } = renderHook(() => usePlaceSearch('pa'), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  const names = result.current.data!.map((p) => p.name);
  expect(names.slice(0, 2)).toEqual(['Panjim', 'Palolem']);
  expect(names.length).toBeLessThanOrEqual(5);
});

it('matches case-insensitively and returns nothing for gibberish', async () => {
  const { result } = renderHook(() => usePlaceSearch('GOKARNA'), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data?.[0]?.name).toBe('Gokarna');

  const none = renderHook(() => usePlaceSearch('zzzz'), { wrapper });
  await waitFor(() => expect(none.result.current.isSuccess).toBe(true));
  expect(none.result.current.data).toEqual([]);
});

it('keeps the previous suggestions while the next search loads', async () => {
  const { result, rerender } = renderHook(({ text }) => usePlaceSearch(text), {
    wrapper,
    initialProps: { text: 'pa' },
  });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  rerender({ text: 'pan' });
  expect(result.current.isPlaceholderData).toBe(true);
  expect(result.current.data?.length).toBeGreaterThan(0);
});
