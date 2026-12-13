import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, it } from 'vitest';

const root = resolve(__dirname, '..');
const manifest = JSON.parse(readFileSync(resolve(root, 'public/manifest.webmanifest'), 'utf8'));

it('names the app and opens standalone from the root', () => {
  expect(manifest).toMatchObject({ name: 'Yalla', start_url: '/', display: 'standalone' });
});

it('points every icon at a file that exists', () => {
  expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
  for (const icon of manifest.icons as { src: string }[]) {
    expect(existsSync(resolve(root, 'public', icon.src.replace(/^\//, '')))).toBe(true);
  }
});

it('offers a maskable icon and matches the theme colour in index.html', () => {
  expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true);
  const html = readFileSync(resolve(root, 'index.html'), 'utf8');
  expect(html).toContain(`content="${manifest.theme_color}"`);
  expect(html).toContain('rel="manifest"');
});
