import { test as setup } from '@playwright/test';

import { signIn } from './helpers';

setup('sign in with the Clerk test account', async ({ page }) => {
  await signIn(page);
  await page.context().storageState({ path: 'e2e/.auth/state.json' });
});
