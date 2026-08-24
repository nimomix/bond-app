// tests/language-switcher.test.ts
// The EN/HE switcher is dark-launched (ENABLE_HEBREW_SWITCHER === false), so its links
// never reach the built site today. Cover both states: the shipped one, and the one the
// v1.1 flag flip turns on — the hrefs have to be base-relative and locale-swapped.
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import LanguageSwitcher from '../src/components/LanguageSwitcher.astro';
import { ENABLE_HEBREW_SWITCHER, LOCALES, SITE_BASE } from '../src/config/site';
import { countOccurrences, renderToDocument } from './helpers/render';

const PATHNAMES = ['/', '/privacy/', '/terms/'] as const;
const BASE_SEGMENT = `${SITE_BASE}/`;

describe('while the flag is off', () => {
  test('the switcher is dark-launched', () => {
    expect(ENABLE_HEBREW_SWITCHER).toBe(false);
  });

  test.each(LOCALES)('renders no markup for %s', async (locale) => {
    const document = await renderToDocument(LanguageSwitcher, { locale, pathname: '/' });
    expect(document.querySelector('nav.lang')).toBeNull();
    expect(document.querySelectorAll('a')).toHaveLength(0);
  });
});

describe('once the flag is flipped', () => {
  let Enabled: Parameters<typeof renderToDocument>[0];

  beforeAll(async () => {
    vi.resetModules();
    vi.doMock('../src/config/site', async () => ({
      ...(await vi.importActual<typeof import('../src/config/site')>('../src/config/site')),
      ENABLE_HEBREW_SWITCHER: true,
    }));
    Enabled = (await import('../src/components/LanguageSwitcher.astro')).default;
  });

  afterEach(() => {
    vi.doUnmock('../src/config/site');
  });

  const combinations = LOCALES.flatMap((locale) =>
    PATHNAMES.map((pathname) => ({ locale, pathname })),
  );

  test.each(combinations)(
    'links to both locales at the same page from $locale $pathname',
    async ({ locale, pathname }) => {
      const document = await renderToDocument(Enabled, { locale, pathname });
      const links = [...document.querySelectorAll('nav.lang a')];

      expect(links).toHaveLength(LOCALES.length);
      expect(links.map((link) => link.getAttribute('href'))).toEqual([
        `${SITE_BASE}/en${pathname}`,
        `${SITE_BASE}/he${pathname}`,
      ]);

      for (const link of links) {
        const href = link.getAttribute('href') as string;
        expect(href.startsWith(BASE_SEGMENT)).toBe(true);
        expect(countOccurrences(href, BASE_SEGMENT)).toBe(1);
        expect(href.endsWith('/')).toBe(true);
      }
    },
  );

  test.each(combinations)(
    'marks $locale as the current page at $pathname',
    async ({ locale, pathname }) => {
      const document = await renderToDocument(Enabled, { locale, pathname });
      const current = [...document.querySelectorAll('nav.lang a[aria-current="page"]')];

      expect(current).toHaveLength(1);
      expect(current[0]?.getAttribute('href')).toBe(`${SITE_BASE}/${locale}${pathname}`);
    },
  );

  test('switching locale keeps the visitor on the same page', async () => {
    const document = await renderToDocument(Enabled, { locale: 'en', pathname: '/privacy/' });
    const hrefs = [...document.querySelectorAll('nav.lang a')].map((link) =>
      link.getAttribute('href'),
    );

    expect(hrefs.every((href) => href?.endsWith('/privacy/'))).toBe(true);
  });
});
