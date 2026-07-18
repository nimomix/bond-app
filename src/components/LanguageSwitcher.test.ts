import { experimental_AstroContainer } from 'astro/container';
import { describe, expect, it, vi } from 'vitest';
import { SITE_BASE } from '../config/site';

// The switcher is feature-flagged off (ENABLE_HEBREW_SWITCHER = false) until Hebrew
// translations ship, which would otherwise hide the hrefs under test. Force it on here
// so the generated markup — and its href logic — stays covered while the flag is off.
vi.mock('../config/site', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../config/site')>();
  return { ...actual, ENABLE_HEBREW_SWITCHER: true };
});

describe('LanguageSwitcher hrefs', () => {
  it('includes SITE_BASE, the locale segment, and preserves the current pathname for both languages', async () => {
    const { default: LanguageSwitcher } = await import('./LanguageSwitcher.astro');
    const container = await experimental_AstroContainer.create();
    const html = await container.renderToString(LanguageSwitcher, {
      props: { locale: 'en', pathname: '/privacy/' },
    });

    expect(html).toContain(`href="${SITE_BASE}/en/privacy/"`);
    expect(html).toContain(`href="${SITE_BASE}/he/privacy/"`);
  });

  it('preserves a trailing slash on the home path', async () => {
    const { default: LanguageSwitcher } = await import('./LanguageSwitcher.astro');
    const container = await experimental_AstroContainer.create();
    const html = await container.renderToString(LanguageSwitcher, {
      props: { locale: 'he', pathname: '/' },
    });

    expect(html).toContain(`href="${SITE_BASE}/en/"`);
    expect(html).toContain(`href="${SITE_BASE}/he/"`);
  });
});
