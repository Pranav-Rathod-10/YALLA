import { expect, test } from '@playwright/test';

import { goTab, openHome } from './helpers';

test('splash gives way to Home with the four-tab bar', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible({ timeout: 15_000 });
  const bar = page.getByRole('navigation', { name: 'Main' });
  for (const tab of ['Home', 'Trips', 'Requests', 'Social']) {
    await expect(bar.getByRole('link', { name: tab })).toBeVisible();
  }
});

test('the tab bar is only on Home, Trips, Requests and Social', async ({ page }) => {
  await openHome(page);
  const bar = page.getByRole('navigation', { name: 'Main' });
  for (const tab of ['Trips', 'Requests', 'Social'] as const) {
    await goTab(page, tab);
    await expect(bar).toBeVisible();
  }
  await page.getByRole('link', { name: 'Alerts' }).click();
  await expect(page.getByRole('heading', { name: 'Alerts' })).toBeVisible();
  await expect(bar).toHaveCount(0);
});

test('Home cards open Trips, Requests, Post a trip and Social', async ({ page }) => {
  await openHome(page);
  const cards: [RegExp, string][] = [
    [/^Trips/, 'Trips'],
    [/^Requests/, 'Requests'],
    [/^Post a trip/i, 'Post a Trip'],
    [/^Social/, 'Big concerts'],
  ];
  for (const [card, heading] of cards) {
    await page.getByRole('link', { name: card }).first().click();
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible();
  }
});
