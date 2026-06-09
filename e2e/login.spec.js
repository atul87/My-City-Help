const { test, expect } = require('@playwright/test');
const { waitForApp } = require('./helpers');

test('home page loads and shows portal', async ({ page }) => {
  await waitForApp(page);
  await expect(page.locator('.main-header, header')).toBeVisible();
});

test('citizen can login via modal', async ({ page }) => {
  await waitForApp(page);

  await page.click('#login-btn');
  await page.fill('#login-phone', '+91-9876543210');
  await page.fill('#login-password', 'demo123');
  await page.locator('#login-form button[type="submit"]').click();

  await expect(page.locator('#user-profile')).toBeVisible({ timeout: 10000 });
});
