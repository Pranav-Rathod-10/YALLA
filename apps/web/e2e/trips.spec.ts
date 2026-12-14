import { expect, test } from '@playwright/test';

import { goTab, openHome } from './helpers';

test('filters combine, clear and show the empty state', async ({ page }) => {
  await page.goto('/trips?to=Gokarna');
  await expect(page.getByText('Gokarna Weekend Road Trip')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Dudhsagar Falls Day Trip')).toHaveCount(0);

  // Destination and Start point together narrow it further.
  await page.goto('/trips?to=Gokarna&from=Vagator');
  await expect(page.getByText('No trips match these filters.')).toBeVisible();

  await page.goto('/trips?from=Panjim');
  await expect(page.getByRole('listitem').first()).toBeVisible();
});

test('concert rides open Trips with both filters, and Candolim Live is empty', async ({ page }) => {
  await openHome(page);
  await goTab(page, 'Social');
  await page.getByRole('button', { name: /Candolim Live/ }).click();
  await page.getByRole('button', { name: /Home → Concert/ }).click();
  await expect(page).toHaveURL(/from=Panjim/);
  await expect(page).toHaveURL(/to=Candolim/);
  await expect(page).not.toHaveURL(/time=/);
  await expect(page.getByText('No trips match these filters.')).toBeVisible();

  await page.goBack();
  await page.getByRole('button', { name: /Sunset Beats Festival/ }).click();
  await page.getByRole('button', { name: /Concert → Home/ }).click();
  await expect(page).toHaveURL(/from=Vagator/);
  await expect(page).toHaveURL(/to=Panjim/);
});
