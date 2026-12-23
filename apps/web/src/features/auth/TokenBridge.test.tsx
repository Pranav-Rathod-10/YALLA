import { render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

const getToken = vi.hoisted(() => vi.fn(async () => 'clerk-session-token'));
vi.mock('@clerk/react', () => ({ useAuth: () => ({ getToken }) }));

const setTokenGetter = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/client', () => ({ setTokenGetter }));

import { TokenBridge } from './TokenBridge';

it('gives the api client a getter that returns the Clerk session token', async () => {
  render(<TokenBridge />);
  const getter = setTokenGetter.mock.calls[0]![0] as () => Promise<string | null>;
  await expect(getter()).resolves.toBe('clerk-session-token');
});

it('stops sending a token after unmount', () => {
  const { unmount } = render(<TokenBridge />);
  unmount();
  const last = setTokenGetter.mock.calls.at(-1)![0] as () => unknown;
  expect(last()).toBeNull();
});
