import { test, expect } from '@playwright/test';

// Smoke coverage for the "coming soon" App Store / Google Play buttons on the
// built en/ landing page, across the mobile and desktop projects configured
// in playwright.config.ts.
test.describe('download buttons (coming soon)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('en/');
  });

  test('expose aria-disabled and reject clicks', async ({ page }) => {
    // The Hero and ComingSoon sections each render an App Store + Google Play button.
    const buttons = page.locator('button.download[data-comingsoon]');
    await expect(buttons).toHaveCount(4);

    for (const button of await buttons.all()) {
      await expect(button).toHaveAttribute('aria-disabled', 'true');
      await expect(button).toBeDisabled();

      const urlBeforeClick = page.url();
      await expect(async () => {
        await button.click({ timeout: 1000 });
      }).rejects.toThrow();
      expect(page.url()).toBe(urlBeforeClick);

      // ⚠ Spec conflict (see DevBoard bond-web-029): the task asks to assert these
      // buttons are "not focusable". They are native <button> elements marked
      // aria-disabled="true" with no `disabled` attribute or tabindex="-1"
      // (src/components/DownloadButtons.astro), so per the WAI-ARIA APG
      // aria-disabled pattern they remain in the tab order on purpose (screen
      // readers can still reach and announce the disabled control). This
      // assertion documents that *actual* focusable behavior instead of silently
      // dropping the "not focusable" check. If Nimo decides the buttons should be
      // truly unfocusable, add tabindex="-1" to DownloadButtons.astro as its own
      // authorized change and flip this assertion to `not.toBeFocused()`.
      await button.focus();
      await expect(button).toBeFocused();
    }
  });

  test('hero baseline screenshot', async ({ page }) => {
    // Baselines are committed with Playwright's platform suffix (currently
    // -darwin only, generated on macOS). If e2e ever runs in CI on Linux/Windows,
    // generate and commit the matching -linux/-win32 baselines first (or run
    // `npx playwright test --update-snapshots` on that platform) — the test will
    // otherwise fail with "no baseline found" rather than a real regression.
    const hero = page.locator('section.hero');
    await expect(hero).toBeVisible();
    await expect(hero).toHaveScreenshot('hero.png', { animations: 'disabled' });
  });
});
