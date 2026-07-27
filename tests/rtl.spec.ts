import { test, expect } from '@playwright/test';
import { RTL_PAGES } from './locale-pages';

for (const path of RTL_PAGES) {
  test(`${path} renders with <html dir="rtl" lang="he">`, async ({ page }) => {
    await page.goto(path);
    const html = page.locator('html');
    await expect(html).toHaveAttribute('dir', 'rtl');
    await expect(html).toHaveAttribute('lang', 'he');
  });
}
