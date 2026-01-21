import { test, expect } from '@playwright/test';
import { injectAxe, checkAxe } from 'axe-playwright';

test('homepage has title', async ({ page }) => {
  await page.goto('/');

  // Expect a title "to contain" a substring.
  await expect(page).toHaveTitle(/IKIGAÏ Market/);
});

test('homepage has logo', async ({ page }) => {
  await page.goto('/');

  // Check if logo is present
  const logo = page.locator('img[alt*="logo"]');
  await expect(logo).toBeVisible();
});

test('homepage accessibility check', async ({ page }) => {
  await page.goto('/');

  await injectAxe(page);
  await checkAxe(page, {
    detailedReport: true,
    detailedReportOptions: { html: true },
  });
});