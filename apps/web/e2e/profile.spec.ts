import { expect, test } from '@playwright/test';

import { openHome, signIn } from './helpers';

test('Alerts lists rows and Profile has no extras', async ({ page }) => {
  await openHome(page);
  await page.getByRole('link', { name: 'Alerts' }).click();
  await expect(page.getByRole('heading', { name: 'Alerts' })).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(7);
  await page.getByRole('button', { name: 'Back' }).click();

  await page
    .getByRole('link', { name: /profile/i })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'Profile' })).toBeAttached();
  await expect(page.getByText('About you')).toBeVisible();
  await expect(page.getByText('Settings', { exact: true })).toBeVisible();
  await expect(page.getByText(/verified/i)).toHaveCount(0);
  await expect(page.getByText(/travel style/i)).toHaveCount(0);
});

// Logging out ends the Clerk session, so this test signs in on its own, away from the shared one.
test('Log out returns to sign in', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    storageState: { cookies: [], origins: [] },
  });
  const page = await context.newPage();
  await signIn(page);
  await page
    .getByRole('link', { name: /profile/i })
    .first()
    .click();
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/sign-in/);
  await context.close();
});
