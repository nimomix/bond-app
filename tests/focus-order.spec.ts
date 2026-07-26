import { test, expect } from '@playwright/test';
import { BASE } from './a11y/serve.mjs';

// Home page for each locale — the only routes where DownloadButtons render.
const PAGES = [
  { path: '/en/', otherLocale: 'he' },
  { path: '/he/', otherLocale: 'en' },
];

for (const { path, otherLocale } of PAGES) {
  test.describe(`focus order — ${path}`, () => {
    test('Tab visits every focusable element in DOM order with a visible focus style', async ({ page }) => {
      await page.goto(`${BASE}${path}`);

      const focusable = page.locator('a[href], button');
      const count = await focusable.count();
      expect(count).toBeGreaterThan(0);

      const visited = [];
      for (let i = 0; i < count; i++) {
        await page.keyboard.press('Tab');
        const el = focusable.nth(i);
        await expect(el, `Tab press #${i + 1} did not land on the expected DOM-order element`).toBeFocused();

        const info = await el.evaluate((node) => {
          const s = getComputedStyle(node);
          return {
            isDownloadButton: node.classList.contains('download'),
            inHero: !!node.closest('.hero'),
            inComingSoon: !!node.closest('#coming-soon'),
            isLanguageSwitcherLink: !!node.closest('nav.lang'),
            inFooter: !!node.closest('footer'),
            outlineVisible: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0,
          };
        });
        expect(info.outlineVisible, `focused element #${i} has no visible focus outline`).toBe(true);
        visited.push(info);
      }

      // DownloadButtons: Hero's pair, then Coming Soon's pair, never interleaved or out of DOM order.
      const heroDownloadIndices = visited
        .map((v, i) => (v.isDownloadButton && v.inHero ? i : -1))
        .filter((i) => i >= 0);
      const comingSoonDownloadIndices = visited
        .map((v, i) => (v.isDownloadButton && v.inComingSoon ? i : -1))
        .filter((i) => i >= 0);
      expect(heroDownloadIndices, 'expected the Hero section to have 2 download buttons').toHaveLength(2);
      expect(comingSoonDownloadIndices, 'expected the Coming Soon section to have 2 download buttons').toHaveLength(2);
      expect(
        Math.max(...heroDownloadIndices),
        'expected every Hero download button to precede every Coming Soon download button in tab order'
      ).toBeLessThan(Math.min(...comingSoonDownloadIndices));

      // LanguageSwitcher is gated behind ENABLE_HEBREW_SWITCHER and currently renders nothing;
      // if/when it's enabled, its header instance must precede its footer instance in tab order.
      const headerSwitcherIdx = visited.findIndex((v) => v.isLanguageSwitcherLink && !v.inFooter);
      const footerSwitcherIdx = visited.findIndex((v) => v.isLanguageSwitcherLink && v.inFooter);
      if (headerSwitcherIdx >= 0 && footerSwitcherIdx >= 0) {
        expect(headerSwitcherIdx).toBeLessThan(footerSwitcherIdx);
      }
    });

    test('LanguageSwitcher is keyboard-activatable', async ({ page }) => {
      await page.goto(`${BASE}${path}`);

      const link = page.locator(`nav.lang a[href$="/${otherLocale}/"]`).first();
      const count = await link.count();
      test.skip(count === 0, 'ENABLE_HEBREW_SWITCHER is false — LanguageSwitcher is not rendered on the current build');

      await link.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(new RegExp(`/${otherLocale}/$`));
    });
  });
}
