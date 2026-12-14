import { expect, type Page } from '@playwright/test';

/** Opens the app and waits for the splash (about 2 s) to give way to Home. */
export async function openHome(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible({ timeout: 15_000 });
}

/** Taps a tab in the floating bar. Client-side only, so mock data kept in memory survives. */
export async function goTab(page: Page, name: 'Home' | 'Trips' | 'Requests' | 'Social') {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click();
}

/** Picks a place in the Location sheet by typing and tapping its suggestion. */
export async function pickPlace(page: Page, row: string, typed: string, name: string) {
  await page.getByRole('button', { name: row }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('textbox').fill(typed);
  await sheet.getByRole('button', { name: new RegExp(`^${name}`) }).click();
}

// Clerk development instances accept any email containing "+clerk_test" and the code 424242.
// These are public test values, not secrets.
const TEST_EMAIL = 'yalla+clerk_test@example.com';
const TEST_CODE = '424242';

/** Signs in with the Clerk test account and waits for Home. */
export async function signIn(page: Page) {
  await page.goto('/sign-in');
  await page.getByLabel(/email address/i).fill(TEST_EMAIL);
  // Clerk rejects a code typed before it has sent one, so wait for that request to finish.
  const codeSent = page.waitForResponse((r) => r.url().includes('prepare_first_factor') && r.ok());
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await codeSent;
  await page
    .getByLabel(/enter verification code/i)
    .first()
    .pressSequentially(TEST_CODE);
  await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible({ timeout: 20_000 });
}
