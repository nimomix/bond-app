import { test, expect } from '@playwright/test';
import { SITE_URL } from '../src/config/site';

type Locale = 'en' | 'he';

interface RouteDef {
  // Path relative to baseURL (no leading slash — see playwright.config.ts note).
  path: string;
  locale: Locale;
  // pathname prop passed to BaseLayout for this page, e.g. "/" or "/privacy/".
  pathname: string;
}

// Mirrors src/pages/{en,he}/{index,privacy,terms}.astro.
const LOCALIZED_ROUTES: RouteDef[] = (['en', 'he'] as const).flatMap((locale) => [
  { path: `${locale}/`, locale, pathname: '/' },
  { path: `${locale}/privacy/`, locale, pathname: '/privacy/' },
  { path: `${locale}/terms/`, locale, pathname: '/terms/' },
]);

for (const route of LOCALIZED_ROUTES) {
  test(`${route.path} — 200, title, lang/dir, canonical & hreflang`, async ({ page }) => {
    const response = await page.goto(route.path);
    expect(response?.status()).toBe(200);

    await expect(page).toHaveTitle(/\S/);

    const html = page.locator('html');
    await expect(html).toHaveAttribute('lang', route.locale);
    await expect(html).toHaveAttribute('dir', route.locale === 'he' ? 'rtl' : 'ltr');

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${SITE_URL}/${route.locale}${route.pathname}`
    );
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
      'href',
      `${SITE_URL}/en${route.pathname}`
    );
    await expect(page.locator('link[rel="alternate"][hreflang="he"]')).toHaveAttribute(
      'href',
      `${SITE_URL}/he${route.pathname}`
    );
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
      'href',
      `${SITE_URL}/en${route.pathname}`
    );
  });
}

test('404.html — 200 with non-empty title', async ({ page }) => {
  const response = await page.goto('404.html');
  expect(response?.status()).toBe(200);

  await expect(page).toHaveTitle(/\S/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('unmatched route falls back to the 404 page', async ({ page }) => {
  const response = await page.goto('this-route-does-not-exist/');
  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle(/\S/);
});
