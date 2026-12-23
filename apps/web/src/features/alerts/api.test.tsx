import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';

import { useMarkAlertsRead } from './api';

it('treats the empty 204 reply to mark-read as success', async () => {
  const client = createQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useMarkAlertsRead(), { wrapper });
  act(() => result.current.mutate());
  await waitFor(() => expect(result.current.isIdle || result.current.isPending).toBe(false));
  expect(result.current.isSuccess).toBe(true);
});
