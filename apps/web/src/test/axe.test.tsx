import { render } from '@testing-library/react';
import { expect, it } from 'vitest';

import { a11yViolations } from './axe';

it('reports real problems so a clean result means something', async () => {
  const { container } = render(
    <main>
      <img src="x.png" />
      <button />
    </main>,
  );
  const found = (await a11yViolations(container)).join('\n');
  expect(found).toContain('image-alt');
  expect(found).toContain('button-name');
});
