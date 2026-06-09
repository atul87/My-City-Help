const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 60000,
  retries: 1,
  workers: 1,
  use: {
    baseURL: 'http://localhost:5000',
    headless: true,
    trace: 'on-first-retry',
    serviceWorkers: 'block',
  },
  webServer: {
    command: 'powershell -NoProfile -Command "Set-Location backend; ..\\.venv\\Scripts\\python.exe seed_data.py; ..\\.venv\\Scripts\\python.exe run.py"',
    url: 'http://localhost:5000/api/health',
    reuseExistingServer: true,
    timeout: 120000,
  },
});
