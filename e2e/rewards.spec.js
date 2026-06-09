const { test, expect } = require('@playwright/test');
const { waitForApp, goToSection } = require('./helpers');

test('rewards section shows reward cards', async ({ page }) => {
  await waitForApp(page);

  await goToSection(page, 'rewards');
  await expect(page.locator('#rewards-section')).toHaveClass(/active/);
  await expect(page.locator('#rewards-grid .card').first()).toBeVisible({ timeout: 10000 });
});
