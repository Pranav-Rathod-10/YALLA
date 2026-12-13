import { expect, test as setup } from '@playwright/test';

// Clerk development instances accept any email containing "+clerk_test" and the code 424242.
// These are public test values, not secrets.
const TEST_EMAIL = 'yalla+clerk_test@example.com';
const TEST_CODE = '424242';

setup('sign in with the Clerk test account', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByLabel(/email address/i).fill(TEST_EMAIL);
  // Clerk rejects a code typed before it has sent one, so wait for that request to finish.
  const codeSent = page.waitForResponse((r) => r.url().includes('prepare_first_factor') && r.ok());
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await codeSent;
  await page.getByLabel(/enter verification code/i).first().pressSequentially(TEST_CODE);
  await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible({ timeout: 20_000 });
  await page.context().storageState({ path: 'e2e/.auth/state.json' });
});
