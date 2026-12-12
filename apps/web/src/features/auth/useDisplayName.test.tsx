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
  clerk.user = { fullName: 'Asha Rao', username: 'asha', primaryEmailAddress: null };
  const { result } = renderHook(() => useDisplayName(), { wrapper });
  expect(result.current).toBe('Asha Rao');
});

it('falls back to the email name when Clerk has no name', () => {
  clerk.user = {
    fullName: '',
    username: null,
    primaryEmailAddress: { emailAddress: 'kabir@example.com' },
  };
  const { result } = renderHook(() => useDisplayName(), { wrapper });
  expect(result.current).toBe('kabir');
});

it('falls back to the API profile when Clerk has not loaded a user', async () => {
  clerk.user = null;
  const { result } = renderHook(() => useDisplayName(), { wrapper });
  expect(result.current).toBeUndefined();
  await waitFor(() => expect(result.current).toBe('Pranav Rathod'));
});
