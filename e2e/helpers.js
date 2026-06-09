async function waitForApp(page) {
  await page.goto('/');
  await page.waitForSelector('#login-btn', { state: 'attached', timeout: 30000 });
  await page.waitForTimeout(4000);
  await page.evaluate(() => {
    localStorage.setItem('onboarding_completed', 'true');
    document.getElementById('onboarding-backdrop')?.remove();
    document.getElementById('onboarding-tooltip')?.remove();
    const el = document.getElementById('loading-screen');
    if (el) el.classList.add('hidden');
  });
}

async function goToSection(page, section) {
  const switched = await page.evaluate((name) => {
    if (window.app && typeof window.app.switchSection === 'function') {
      window.app.switchSection(name);
      return true;
    }
    return false;
  }, section);

  if (!switched) {
    const tab = page.locator(`.nav-tab[data-section="${section}"]`);
    await tab.scrollIntoViewIfNeeded();
    await tab.click();
  }
}

module.exports = { waitForApp, goToSection };
