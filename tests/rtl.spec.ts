import { test, expect } from '@playwright/test';

// Every page BaseLayout renders exists in both locales at the same slug.
const PAGES = ['/', '/privacy/', '/terms/'];

const DIR_BY_LOCALE = { en: 'ltr', he: 'rtl' } as const;

for (const path of PAGES) {
  for (const locale of ['en', 'he'] as const) {
    test(`${locale}${path} sets dir="${DIR_BY_LOCALE[locale]}" on <html>`, async ({ page }) => {
      await page.goto(`${locale}${path}`);

      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.locator('html')).toHaveAttribute('dir', DIR_BY_LOCALE[locale]);
    });
  }
}

// Pixel snapshots are sensitive to the OS's font rasterizer, so baselines
// are only meaningful when generated and compared on the same platform.
// Run locally with `npm run test:e2e` before merging RTL-sensitive changes;
// excluded from CI via the @visual tag (see .github/workflows/test.yml).
test.describe('visual regression', { tag: '@visual' }, () => {
  for (const path of PAGES) {
    for (const locale of ['en', 'he'] as const) {
      const name = path === '/' ? 'home' : path.replace(/\//g, '');

      test(`${locale}${path} full page matches snapshot`, async ({ page }) => {
        await page.goto(`${locale}${path}`);
        await page.waitForLoadState('networkidle');

        await expect(page).toHaveScreenshot(`${locale}-${name}.png`, {
          fullPage: true,
          animations: 'disabled',
        });
      });
    }
  }
});

test.describe('mirrored components', { tag: '@visual' }, () => {
  for (const locale of ['en', 'he'] as const) {
    test(`${locale} BondCard mirrors layout correctly`, async ({ page }) => {
      await page.goto(`${locale}/`);
      const card = page.locator('.bond').first();
      await card.scrollIntoViewIfNeeded();

      await expect(card).toHaveScreenshot(`${locale}-bond-card.png`, {
        animations: 'disabled',
      });
    });

    test(`${locale} PhoneFrame tilt mirrors correctly`, async ({ page }) => {
      await page.goto(`${locale}/`);
      const phone = page.locator('.phone').first();
      await phone.scrollIntoViewIfNeeded();

      await expect(phone).toHaveScreenshot(`${locale}-phone-frame.png`, {
        animations: 'disabled',
      });
    });
  }
});
