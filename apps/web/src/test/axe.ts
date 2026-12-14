import axe from 'axe-core';

/**
 * Runs axe on `container` and returns readable violation lines. Colour contrast is off because
 * jsdom has no layout or computed colours; contrast is checked by hand against the spec tokens.
 */
export async function a11yViolations(container: Element): Promise<string[]> {
  const result = await axe.run(container, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return result.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(' | ')})`,
  );
}
