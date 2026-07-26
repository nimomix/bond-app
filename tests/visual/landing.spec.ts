import { test, expect, type Locator, type Page } from '@playwright/test';

/**
 * Visual/RTL regression coverage for the landing page's above-the-fold
 * sections. `he` is feature-flagged off in the live nav (ENABLE_HEBREW_SWITCHER
 * in src/config/site.ts) but the /he/ route still builds, so we exercise it
 * directly to catch mirroring/layout breaks before the switcher ships in v1.1.
 *
 * src/i18n/he.json is still mostly "TBD" placeholder copy pending the v1.1
 * translation pass, so `he` is NOT pixel-snapshotted here — that would lock in
 * placeholder text as a "golden" baseline. Instead we assert RTL structure
 * (dir attribute, mirrored visual order, mirrored phone tilt) against the
 * real DOM/CSS, which is representative regardless of the copy inside it.
 * Pixel baselines for `he` land in the v1.1 PR once he.json has real content.
 */

async function waitForImages(locator: Locator) {
  // Images are loading="lazy"; force the ones within this locator to resolve
  // before screenshotting. Scoped to the locator (not document.images) so it
  // doesn't rely on the whole page fitting inside the lazy-load prefetch distance.
  await locator.evaluate(async (root) => {
    const images = Array.from(root.querySelectorAll('img'));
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

async function gotoLocale(page: Page, locale: 'en' | 'he', dir: 'ltr' | 'rtl') {
  // No leading slash: resolve relative to baseURL's /bond-app path, not the origin root.
  await page.goto(`${locale}/`);
  await expect(page.locator('html')).toHaveAttribute('dir', dir);
}

async function waitForFonts(page: Page) {
  // Hero/tagline use self-hosted + Google Fonts with font-display: swap; both
  // render a fallback glyph first and swap in async with no deadline. Without
  // this, toHaveScreenshot can fire before the swap completes and capture
  // fallback-font glyphs that diverge from baselines captured locally.
  await page.evaluate(() => document.fonts.ready);
}

test.describe('landing page — en', () => {
  test('hero + phone frame renders correctly (en)', async ({ page }) => {
    await gotoLocale(page, 'en', 'ltr');
    const hero = page.locator('section.hero');
    await waitForImages(hero);
    await waitForFonts(page);
    await expect(hero).toHaveScreenshot('hero-en.png');
  });

  test('three pillars renders correctly (en)', async ({ page }) => {
    await gotoLocale(page, 'en', 'ltr');
    const pillars = page.getByLabel('Features');
    await pillars.scrollIntoViewIfNeeded();
    await waitForImages(pillars);
    await waitForFonts(page);
    await expect(pillars).toHaveScreenshot('pillars-en.png');
  });

  test('full landing page renders correctly (en)', async ({ page }) => {
    await gotoLocale(page, 'en', 'ltr');
    await waitForImages(page.locator('body'));
    await waitForFonts(page);
    await expect(page).toHaveScreenshot('landing-en.png', { fullPage: true });
  });
});

test.describe('landing page — he (RTL structure only, no pixel baselines)', () => {
  test('hero mirrors text/visual columns in RTL', async ({ page }) => {
    await gotoLocale(page, 'he', 'rtl');
    const heroText = page.locator('section.hero .hero-text');
    const heroVisual = page.locator('section.hero .hero-visual');
    const [textBox, visualBox] = await Promise.all([heroText.boundingBox(), heroVisual.boundingBox()]);
    expect(textBox).not.toBeNull();
    expect(visualBox).not.toBeNull();
    // hero-text is the first DOM child; in RTL it must render on the right of
    // hero-visual (mirrored), whereas in LTR it renders on the left.
    expect(textBox!.x).toBeGreaterThan(visualBox!.x);
  });

  test('phone frame tilt is mirrored in RTL', async ({ page }) => {
    await gotoLocale(page, 'he', 'rtl');
    const phone = page.locator('section.hero .phone').first();
    const transform = await phone.evaluate((el) => getComputedStyle(el).transform);
    // A positive `--tilt` rotates negative in RTL (see PhoneFrame.astro), so
    // the resulting matrix's rotation component must be non-positive.
    const match = transform.match(/^matrix\(([^,]+),\s*([^,]+),/);
    expect(match, `expected a rotation matrix, got "${transform}"`).not.toBeNull();
    const [, a, b] = match!;
    const angle = Math.atan2(parseFloat(b), parseFloat(a));
    expect(angle).toBeLessThanOrEqual(0);
  });

  test('pillars grid visually reverses order in RTL', async ({ page }) => {
    await gotoLocale(page, 'he', 'rtl');
    const pillars = page.getByLabel('Features');
    await pillars.scrollIntoViewIfNeeded();
    const articles = pillars.locator('.pillar');
    const boxes = await articles.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().x));
    expect(boxes.length).toBeGreaterThan(1);
    // First pillar in DOM order should render furthest right in RTL.
    const sorted = [...boxes].sort((a, b) => b - a);
    expect(boxes[0]).toBe(sorted[0]);
  });
});
