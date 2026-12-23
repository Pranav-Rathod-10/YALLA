import { readFileSync } from 'node:fs';

import { colors } from '@yalla/shared';
import { expect, it } from 'vitest';

const css = readFileSync('src/styles/globals.css', 'utf8');
const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

// The phone app reads these colours from the shared package; the web app reads them from CSS.
it.each(Object.entries(colors))('has the same %s as the phone app', (name, value) => {
  expect(css).toContain(`--color-${kebab(name)}: ${value};`);
});

it('uses the font names that the font packages register', () => {
  for (const font of ['inter', 'space-grotesk']) {
    const file = readFileSync(`node_modules/@fontsource-variable/${font}/index.css`, 'utf8');
    const name = /font-family: '([^']+)'/.exec(file)![1];
    expect(css).toContain(`'${name}'`);
  }
});
