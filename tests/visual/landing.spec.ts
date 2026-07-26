import { test, expect, type Page } from '@playwright/test';

/**
 * Visual/RTL regression coverage for the landing page's above-the-fold
 * sections. `he` is feature-flagged off in the live nav (ENABLE_HEBREW_SWITCHER
 * in src/config/site.ts) but the /he/ route still builds, so we snapshot it
 * directly to catch mirroring/layout breaks before the switcher ships in v1.1.
 */
const LOCALES = [
  { code: 'en', dir: 'ltr' },
  { code: 'he', dir: 'rtl' },
] as const;

async function preparePage(page: Page, locale: (typeof LOCALES)[number]['code']) {
  // No leading slash: resolve relative to baseURL's /bond-app path, not the origin root.
  await page.goto(`${locale}/`);
  await expect(page.locator('html')).toHaveAttribute('dir', LOCALES.find((l) => l.code === locale)!.dir);
  // Images are loading="lazy"; force them to resolve before screenshotting.
  await page.evaluate(async () => {
    const images = Array.from(document.images);
    await Promise.all(
      images.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((resolve) => {
              img.addEventListener('load', resolve, { once: true });
              img.addEventListener('error', resolve, { once: true });
            })
      )
    );
  });
}

for (const { code } of LOCALES) {
  test.describe(`landing page — ${code}`, () => {
    test(`hero + phone frame renders correctly (${code})`, async ({ page }) => {
      await preparePage(page, code);
      const hero = page.locator('section.hero');
      await expect(hero).toHaveScreenshot(`hero-${code}.png`);
    });

    test(`three pillars renders correctly (${code})`, async ({ page }) => {
      await preparePage(page, code);
      const pillars = page.getByLabel('Features');
      await pillars.scrollIntoViewIfNeeded();
      await expect(pillars).toHaveScreenshot(`pillars-${code}.png`);
    });

    test(`full landing page renders correctly (${code})`, async ({ page }) => {
      await preparePage(page, code);
      await expect(page).toHaveScreenshot(`landing-${code}.png`, { fullPage: true });
    });
  });
}
