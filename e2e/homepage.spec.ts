import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';

const readJson = (path: string) =>
  JSON.parse(readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf-8'));

const en = readJson('../src/i18n/en.json');
const he = readJson('../src/i18n/he.json');

const LOCALES = [
  { code: 'en', dir: 'ltr', strings: en },
  { code: 'he', dir: 'rtl', strings: he },
] as const;

for (const { code, dir, strings } of LOCALES) {
  test.describe(`${code} homepage`, () => {
    test('renders every section with expected headings and no console errors', async ({ page }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));

      const response = await page.goto(`/bond-app/${code}/`, { waitUntil: 'networkidle' });
      expect(response?.ok()).toBeTruthy();

      const html = page.locator('html');
      await expect(html).toHaveAttribute('lang', code);
      await expect(html).toHaveAttribute('dir', dir);

      // Hero — the page's single h1
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1#hero-tagline')).toHaveText(strings.hero.tagline);

      // What is a Bond
      await expect(page.locator('h2#what-headline')).toHaveText(strings.whatIsABond.headline);

      // Three pillars
      const pillarTitles = page.locator('section[aria-label="Features"] h3.title');
      await expect(pillarTitles).toHaveCount(strings.pillars.items.length);
      for (const [i, item] of strings.pillars.items.entries()) {
        await expect(pillarTitles.nth(i)).toHaveText(item.title);
      }

      // Refrain
      await expect(page.locator('h2#refrain-headline')).toHaveText(strings.refrain.headline);

      // All in one place
      await expect(page.locator('h2#aiop-headline')).toHaveText(strings.allInOnePlace.headline);

      // Coming soon
      await expect(page.locator('h2#cs-headline')).toHaveText(strings.comingSoon.headline);

      expect(consoleErrors, `console errors on /${code}/: ${consoleErrors.join('; ')}`).toEqual([]);
      expect(pageErrors, `uncaught page errors on /${code}/: ${pageErrors.join('; ')}`).toEqual([]);
    });
  });
}
