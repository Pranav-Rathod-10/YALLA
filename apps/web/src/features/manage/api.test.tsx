import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';

import { useTripRequests, useTripTravellers } from './api';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>
);

it('lists pending requests for one managed trip', async () => {
  const { result } = renderHook(() => useTripRequests('trip-9', 'pending'), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data?.length).toBe(2);
  expect(result.current.data?.every((r) => r.trip_id === 'trip-9')).toBe(true);
});

it('splits travelling and dropped out people', async () => {
  const { result } = renderHook(() => useTripTravellers('trip-9'), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  const statuses = result.current.data?.map((t) => t.status);
  expect(statuses).toContain('travelling');
  expect(statuses).toContain('dropped_out');
});
