import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, it } from 'vitest';

const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const css = readFileSync(resolve(process.cwd(), 'src/styles/globals.css'), 'utf8');

it('lets the page draw under the notch (viewport-fit=cover)', () => {
  expect(html).toMatch(/name="viewport"[^>]*viewport-fit=cover/);
});

it('uses the brand colour for the browser chrome', () => {
  expect(html).toContain('<meta name="theme-color" content="#2f9e5e"');
});

it('keeps inputs at 16px or more so iOS does not zoom', () => {
  expect(css).toContain('font-size: max(16px, 1em)');
});
