import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterAll, afterEach } from 'vitest';

import { resetRequestState } from '@/mocks/handlers/requests';
import { resetTripState } from '@/mocks/handlers/trips';
import { server } from '@/mocks/server';

// Listen at import time: the api client captures global fetch when it is created.
server.listen({ onUnhandledFrame: 'error' });
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetTripState();
  resetRequestState();
});
afterAll(() => server.close());

// jsdom lacks these browser APIs; Radix and Vaul use them for sheets and menus.
Element.prototype.setPointerCapture ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => {};
