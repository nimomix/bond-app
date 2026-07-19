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
    }
  });

  test('hero baseline screenshot', async ({ page }) => {
    const hero = page.locator('section.hero');
    await expect(hero).toBeVisible();
    await expect(hero).toHaveScreenshot('hero.png', { animations: 'disabled' });
  });
});
