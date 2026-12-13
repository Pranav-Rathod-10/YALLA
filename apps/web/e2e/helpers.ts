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
