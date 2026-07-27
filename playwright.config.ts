import { defineConfig, devices } from '@playwright/test';
import { SITE_BASE } from './src/config/site';

const PORT = 4321;
// Trailing slash matters: Playwright joins `baseURL` + relative `page.goto()` paths via
// the URL() constructor, which drops the last base path segment unless it ends in "/".
const baseURL = `http://localhost:${PORT}${SITE_BASE}/`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT}`,
    url: `${baseURL}en/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
