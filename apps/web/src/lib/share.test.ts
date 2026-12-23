import { afterEach, expect, it, vi } from 'vitest';

import { shareLink } from './share';

const url = `${window.location.origin}/e/event-1`;
const clipboard = { writeText: vi.fn(() => Promise.resolve()) };

function setNavigator(share?: () => Promise<void>) {
  vi.stubGlobal('navigator', { clipboard, share });
}

afterEach(() => {
  vi.unstubAllGlobals();
  clipboard.writeText.mockClear();
});

it('opens the share menu when the phone has one', async () => {
  const share = vi.fn(() => Promise.resolve());
  setNavigator(share);
  await shareLink('/e/event-1', 'Share a cab');
  expect(share).toHaveBeenCalledWith({ text: 'Share a cab', url });
  expect(clipboard.writeText).not.toHaveBeenCalled();
});

it('copies nothing when the person closes the menu', async () => {
  setNavigator(() => Promise.reject(new DOMException('closed', 'AbortError')));
  await shareLink('/e/event-1', 'Share a cab');
  expect(clipboard.writeText).not.toHaveBeenCalled();
});

it('copies the link where there is no share menu', async () => {
  setNavigator();
  await shareLink('/e/event-1', 'Share a cab');
  expect(clipboard.writeText).toHaveBeenCalledWith(url);
});
