const { test, expect } = require('@playwright/test');
const { waitForApp } = require('./helpers');

test('offline page is served', async ({ page }) => {
  const response = await page.goto('/offline.html');
  expect(response.status()).toBe(200);
  await expect(page.locator('body')).toContainText('offline', { ignoreCase: true });
});

test('service worker script is available', async ({ page }) => {
  const response = await page.goto('/sw.js');
  expect(response.status()).toBe(200);
  await expect(page.locator('body')).toContainText('addEventListener');
});
