/** Reads a design token (CSS variable) from the document so Clerk matches the app theme. */
function token(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

/**
 * Clerk `appearance` built from the tokens in `styles/globals.css`.
 * Call at render time (after the stylesheet has loaded), not at import time.
 */
export function buildAppearance() {
  return {
    variables: {
      colorPrimary: token('--color-brand', '#2f9e5e'),
      colorDanger: token('--color-danger', '#b3261e'),
      colorText: token('--color-ink', '#141816'),
      colorTextSecondary: token('--color-muted', '#5b625e'),
      colorBackground: token('--color-surface', '#ffffff'),
      colorNeutral: token('--color-ink', '#141816'),
      fontFamily: token('--font-sans', 'system-ui, sans-serif'),
      borderRadius: '14px',
    },
    elements: {
      rootBox: 'w-full',
      cardBox: 'w-full shadow-card',
      formButtonPrimary: 'min-h-12 text-base font-semibold normal-case',
    },
  };
}
