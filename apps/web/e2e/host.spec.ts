import { expect, test } from '@playwright/test';

import { goTab, openHome } from './helpers';

test('host manages requests and chats on the Trip Board', async ({ page }) => {
  await openHome(page);
  await goTab(page, 'Trips');
  await page.getByText('Margao Food Trail').first().click();
  await expect(page.getByText('You are hosting this trip')).toBeVisible();

  await page.getByRole('link', { name: /Manage/ }).click();
  await expect(page.getByRole('tab', { name: 'Requests (2)' })).toBeVisible();
  await page
    .getByRole('button', { name: /^Accept/ })
    .first()
    .click();
  await expect(page.getByRole('tab', { name: 'Requests (1)' })).toBeVisible();
  await page.getByRole('tab', { name: /Travelling/ }).click();
  await expect(page.getByText('Daniel R')).toBeVisible();

  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('link', { name: 'Trip Board' }).click();
  await expect(page.getByText('Perfect, see you there.')).toBeVisible();
  await page.getByRole('textbox', { name: 'Message' }).fill('Leaving at 10 sharp');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText('Leaving at 10 sharp')).toBeVisible();
});

test('a completed trip board is frozen', async ({ page }) => {
  await openHome(page);
  await page.goto('/trips/trip-10/board');
  await expect(page.getByText('Channel is frozen')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('textbox', { name: 'Message' })).toBeDisabled();
});
