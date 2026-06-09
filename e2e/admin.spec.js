const { test, expect } = require('@playwright/test');
const { waitForApp, goToSection } = require('./helpers');

test('admin section login form exists', async ({ page }) => {
  await waitForApp(page);

  await goToSection(page, 'admin');
  await expect(page.locator('#admin-section')).toHaveClass(/active/);
  await expect(page.locator('#admin-username')).toBeVisible();
});
