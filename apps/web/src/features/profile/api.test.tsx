import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { cityLabel } from '@/lib/api/assumed/me';
import { placeByName } from '@/mocks/data/places';

import { useMe } from './api';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>
);

it('loads the current user with their home place', async () => {
  const { result } = renderHook(() => useMe(), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data?.name).toBe('Pranav Rathod');
  expect(result.current.data?.home_place?.name).toBe('Panjim');
});

it('formats the city label from the place address', () => {
  expect(cityLabel(placeByName('Panjim'))).toBe('Panjim, Goa');
  expect(cityLabel(placeByName('Hampi'))).toBe('Hampi, Karnataka');
  expect(cityLabel(null)).toBeUndefined();
});
