import { afterEach, expect, it } from 'vitest';

import { buildAppearance } from './appearance';

afterEach(() => document.documentElement.removeAttribute('style'));

it('takes the primary colour from the --color-brand token', () => {
  document.documentElement.style.setProperty('--color-brand', '#123456');
  expect(buildAppearance().variables.colorPrimary).toBe('#123456');
});

it('falls back to the spec brand colour when the token is not loaded', () => {
  expect(buildAppearance().variables.colorPrimary).toBe('#2f9e5e');
});

it('uses the 14px button radius from the spec', () => {
  expect(buildAppearance().variables.borderRadius).toBe('14px');
});
