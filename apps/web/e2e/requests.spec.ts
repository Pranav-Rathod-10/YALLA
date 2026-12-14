import { expect, test } from '@playwright/test';

import { goTab, openHome } from './helpers';

test('request flow: send, see it Pending under Sent, then cancel', async ({ page }) => {
  await openHome(page);
  await goTab(page, 'Trips');
  await page.getByText('Gokarna Weekend Road Trip').first().click();
  await page.getByRole('button', { name: 'Request to Join' }).click();

  const message = page.getByRole('textbox');
  await message.fill('Can I bring a small bag?');
  await expect(page.getByText('24/1024 characters')).toBeVisible();
  await page.getByRole('button', { name: 'Send Request' }).click();

  await expect(page.getByRole('button', { name: 'Request sent' })).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await goTab(page, 'Requests');
  const sent = page.getByRole('listitem').first();
  await expect(sent).toContainText('Gokarna Weekend Road Trip');
  await expect(sent).toContainText('Pending');

  // Cancel from the trip, like the spec's "tap Request sent".
  await goTab(page, 'Trips');
  await page.getByText('Gokarna Weekend Road Trip').first().click();
  await page.getByRole('button', { name: 'Request sent' }).click();
  await expect(page.getByRole('button', { name: 'Request to Join' })).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await goTab(page, 'Requests');
  await expect(page.getByText('Gokarna Weekend Road Trip')).toHaveCount(0);
});

test('received requests: Accept and Decline update the pill and drop the buttons', async ({
  page,
}) => {
  await openHome(page);
  await goTab(page, 'Requests');
  await page.getByRole('radio', { name: 'Received' }).click();

  // Rows are found by who asked, because a decided row no longer has its buttons.
  const names = async (verb: 'Accept' | 'Decline') => {
    const label = await page
      .getByRole('button', { name: new RegExp(`^${verb} `) })
      .first()
      .getAttribute('aria-label');
    return label!.replace(`${verb} `, '');
  };

  const acceptName = await names('Accept');
  const acceptRow = page.getByRole('listitem').filter({ hasText: acceptName }).first();
  await page.getByRole('button', { name: `Accept ${acceptName}` }).click();
  await expect(acceptRow.getByText('Accepted')).toBeVisible();
  await expect(acceptRow.getByRole('button')).toHaveCount(0);

  const declineName = await names('Decline');
  const declineRow = page.getByRole('listitem').filter({ hasText: declineName }).first();
  await page.getByRole('button', { name: `Decline ${declineName}` }).click();
  await expect(declineRow.getByText('Declined')).toBeVisible();
  await expect(declineRow.getByRole('button')).toHaveCount(0);
});
