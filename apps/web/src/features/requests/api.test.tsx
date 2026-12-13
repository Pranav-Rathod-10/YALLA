import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it } from 'vitest';

import { createQueryClient } from '@/app/query-client';

import { useCancelRequest, useRequests, useSendRequest } from './api';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>
);

it('puts a newly requested trip at the top of Sent as Pending', async () => {
  const send = renderHook(() => useSendRequest('trip-1'), { wrapper });
  send.result.current.mutate('Can I bring a bag?');
  await waitFor(() => expect(send.result.current.isSuccess).toBe(true));

  const sent = renderHook(() => useRequests('sent'), { wrapper });
  await waitFor(() => expect(sent.result.current.isSuccess).toBe(true));
  const first = sent.result.current.data![0]!;
  expect(first).toMatchObject({
    trip_id: 'trip-1',
    status: 'pending',
    message: 'Can I bring a bag?',
  });
});

it('removes a cancelled request from Sent', async () => {
  const sent = renderHook(() => useRequests('sent'), { wrapper });
  await waitFor(() => expect(sent.result.current.isSuccess).toBe(true));
  const pending = sent.result.current.data!.find((r) => r.status === 'pending')!;

  const cancel = renderHook(() => useCancelRequest(pending.trip_id), { wrapper });
  cancel.result.current.mutate(pending.id);
  await waitFor(() => expect(cancel.result.current.isSuccess).toBe(true));

  const after = renderHook(() => useRequests('sent'), { wrapper });
  await waitFor(() => expect(after.result.current.isSuccess).toBe(true));
  expect(after.result.current.data!.some((r) => r.id === pending.id)).toBe(false);
});
