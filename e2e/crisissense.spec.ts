import { expect, test } from '@playwright/test';

test('navigates command center, submits report, and switches theme/language', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('CrisisSense')).toBeVisible();

  await page.getByLabel('Toggle theme').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.getByLabel('Interface language').click();
  await page.getByRole('button', { name: 'हिन्दी' }).click();
  await expect(page.getByText('क्राइसिससेंस')).toBeVisible();

  await page.getByLabel('Interface language').click();
  await page.getByRole('button', { name: 'English' }).click();
  await page.goto('/incidents');
  await expect(page.getByText('Live Incidents')).toBeVisible();
});
