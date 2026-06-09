const { test, expect } = require('@playwright/test');
const { waitForApp, goToSection } = require('./helpers');

test('navigate to report section', async ({ page }) => {
  await waitForApp(page);

  await goToSection(page, 'report');
  await expect(page.locator('#report-section')).toHaveClass(/active/);
  await expect(page.locator('#category-grid')).toBeVisible();
});

test('track section accepts tracking id input', async ({ page }) => {
  await waitForApp(page);

  await goToSection(page, 'track');
  await expect(page.locator('#tracking-id')).toBeVisible();
  await page.fill('#tracking-id', 'KNP-2026-001');
});
