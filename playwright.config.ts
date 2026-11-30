import { defineConfig, devices } from '@playwright/test';

const isCi = Boolean(process.env['CI']);

/**
 * Real-browser tests: user flows, axe accessibility scans (including error states), reflow at
 * 320 px and target sizes. The API is always mocked; see e2e/fixtures.ts.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:4200',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm start',
    url: 'http://localhost:4200',
    reuseExistingServer: !isCi,
    timeout: 120_000,
  },
});
