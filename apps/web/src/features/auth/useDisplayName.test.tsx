import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';

import { createQueryClient } from '@/app/query-client';

const clerk = vi.hoisted(() => ({ user: null as unknown }));
vi.mock('@clerk/react', () => ({ useUser: () => ({ user: clerk.user }) }));

import { useDisplayName } from './useDisplayName';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>
);

it('prefers the Clerk full name', () => {
  clerk.user = { fullName: 'Emma Ross', username: 'emma', primaryEmailAddress: null };
  const { result } = renderHook(() => useDisplayName(), { wrapper });
  expect(result.current).toBe('Emma Ross');
});

it('falls back to the email name when Clerk has no name', () => {
  clerk.user = {
    fullName: '',
    username: null,
    primaryEmailAddress: { emailAddress: 'kevin@example.com' },
  };
  const { result } = renderHook(() => useDisplayName(), { wrapper });
  expect(result.current).toBe('kevin');
});

it('falls back to the API profile when Clerk has not loaded a user', async () => {
  clerk.user = null;
  const { result } = renderHook(() => useDisplayName(), { wrapper });
  expect(result.current).toBeUndefined();
  await waitFor(() => expect(result.current).toBe('John Miller'));
});
