import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { BASE } from './a11y/serve.mjs';

// The 6 published routes (3 legal pages x 2 locales).
const ROUTES = [
  { path: '/en/', locale: 'en', dir: 'ltr' },
  { path: '/en/privacy/', locale: 'en', dir: 'ltr' },
  { path: '/en/terms/', locale: 'en', dir: 'ltr' },
  { path: '/he/', locale: 'he', dir: 'rtl' },
  { path: '/he/privacy/', locale: 'he', dir: 'rtl' },
  { path: '/he/terms/', locale: 'he', dir: 'rtl' },
];

// Rules covering image alt text, landmarks, and heading order — kept as an
// explicit allowlist so unrelated axe rules can't silently widen scope.
//
// 'color-contrast' is deliberately NOT enforced here: --text-secondary and
// --text-muted (src/styles/tokens.css) fail it site-wide against --bg at
// caption/micro sizes. Fixing that means changing the shipped color palette,
// which is a design decision reserved for Nimo (see bond-web-057 review) and
// out of scope for wiring up this test suite. Tracked as a follow-up board task.
const RULES = [
  'image-alt',
  'heading-order',
  'landmark-one-main',
  'landmark-unique',
  'landmark-no-duplicate-main',
  'landmark-no-duplicate-banner',
  'landmark-no-duplicate-contentinfo',
  'landmark-banner-is-top-level',
  'landmark-contentinfo-is-top-level',
  'landmark-main-is-top-level',
  'landmark-complementary-is-top-level',
];

for (const route of ROUTES) {
  test.describe(route.path, () => {
    test(`has no axe violations for ${RULES.join(', ')}`, async ({ page }) => {
      await page.goto(`${BASE}${route.path}`);

      const results = await new AxeBuilder({ page }).withRules(RULES).analyze();

      expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
    });

    test('has exactly one h1', async ({ page }) => {
      await page.goto(`${BASE}${route.path}`);
      await expect(page.locator('h1')).toHaveCount(1);
    });

    test('has a main landmark', async ({ page }) => {
      await page.goto(`${BASE}${route.path}`);
      await expect(page.locator('main')).toHaveCount(1);
    });

    test('has no images missing alt text', async ({ page }) => {
      await page.goto(`${BASE}${route.path}`);
      const images = page.locator('img');
      const count = await images.count();
      for (let i = 0; i < count; i++) {
        const alt = await images.nth(i).getAttribute('alt');
        expect(alt, `image #${i} on ${route.path} is missing alt text`).not.toBeNull();
      }
    });

    test(`keeps dir/lang intact for ${route.locale}`, async ({ page }) => {
      await page.goto(`${BASE}${route.path}`);
      const html = page.locator('html');
      await expect(html).toHaveAttribute('lang', route.locale);
      await expect(html).toHaveAttribute('dir', route.dir);
    });
  });
}
