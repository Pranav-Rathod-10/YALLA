import { expect, test } from '@playwright/test';

import { openHome, pickPlace } from './helpers';

test('validation message shows until the required fields are filled', async ({ page }) => {
  await openHome(page);
  await page.getByRole('link', { name: /^Post a trip/i }).click();
  await page.getByRole('button', { name: 'Post Trip' }).click();
  await expect(page.getByRole('alert')).toContainText('Add destination');
});

test('seats stay between 1 and 3 with a live "You + n" line', async ({ page }) => {
  await openHome(page);
  await page.getByRole('link', { name: /^Post a trip/i }).click();
  const more = page.getByRole('button', { name: 'Increase seats' });
  const fewer = page.getByRole('button', { name: 'Decrease seats' });
  await more.click();
  await expect(more).toBeDisabled();
  await expect(page.getByText(/You \+ 3/)).toBeVisible();
  await fewer.click();
  await fewer.click();
  await expect(fewer).toBeDisabled();
  await expect(page.getByText(/You \+ 1/)).toBeVisible();
});

test('a Females only trip shows the pink chip on Trips and on its details', async ({
  page,
}) => {
  await openHome(page);
  await page.getByRole('link', { name: /^Post a trip/i }).click();

  await pickPlace(page, 'Destination', 'gokarna', 'Gokarna');
  await pickPlace(page, 'Starting from', 'panjim', 'Panjim');

  await page.getByRole('button', { name: 'Date' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^\w{3}, \d+ \w{3}$/ })
    .and(page.locator(':not([disabled])'))
    .first()
    .click();
  await page.getByRole('button', { name: 'Done' }).click();

  await page.getByRole('button', { name: 'Departure time' }).click();
  await page.getByRole('radio', { name: /15/ }).click();
  await page.getByRole('button', { name: 'Done' }).click();

  await page.getByRole('switch', { name: 'Females only' }).click();
  await page.getByRole('button', { name: 'Post Trip' }).click();

  await expect(page.getByText('Trip posted')).toBeVisible();
  await expect(page).toHaveURL(/\/trips$/);
  const posted = page.getByRole('listitem').filter({ hasText: 'Trip to Gokarna' }).first();
  await expect(posted).toContainText('Females only');

  await posted.click();
  await expect(page.getByText('Females only').first()).toBeVisible();
});
