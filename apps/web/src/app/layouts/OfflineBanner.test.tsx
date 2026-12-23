import { act, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { OfflineBanner } from './OfflineBanner';

afterEach(() => vi.restoreAllMocks());

const setOnline = (online: boolean) => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online);
  act(() => void window.dispatchEvent(new Event(online ? 'online' : 'offline')));
};

it('is hidden while online', () => {
  render(<OfflineBanner />);
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

it('appears when the connection drops and goes when it returns', () => {
  render(<OfflineBanner />);
  setOnline(false);
  expect(screen.getByRole('status')).toHaveTextContent('You are offline');
  setOnline(true);
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});
