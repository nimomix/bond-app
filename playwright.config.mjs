import { defineConfig, devices } from '@playwright/test';
import { BASE, PORT } from './tests/a11y/serve.mjs';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'node tests/a11y/serve.mjs',
    url: `http://127.0.0.1:${PORT}${BASE}/en/`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
