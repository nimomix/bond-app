import { defineConfig, devices } from '@playwright/test';

const PORT = 4321;
// Trailing slash matters: with a leading-slash path, `new URL('/en/', baseURL)`
// discards the `/bond-app` segment entirely (WHATWG URL resolution treats a
// leading slash as absolute). Paths in tests must be relative (no leading slash).
const BASE_URL = `http://localhost:${PORT}/bond-app/`;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: `${BASE_URL}en/`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
