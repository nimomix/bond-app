// tests/site-config.test.ts
// The site constants are hand-written duplicates of astro.config.mjs's `site` + `base`.
// If the two ever drift, every canonical URL, hreflang tag and base-path asset on the
// deployed site breaks at once — so pin them to each other here.
import { describe, expect, test } from 'vitest';
import astroConfig from '../astro.config.mjs';
import {
  DEFAULT_LOCALE,
  LOCALES,
  SITE_BASE,
  SITE_URL,
} from '../src/config/site';

const site = astroConfig.site as string;
const base = astroConfig.base as string;

describe('SITE_BASE', () => {
  test('is an absolute path with no trailing slash', () => {
    expect(SITE_BASE.startsWith('/')).toBe(true);
    expect(SITE_BASE.endsWith('/')).toBe(false);
  });

  test('equals astro.config.mjs `base`', () => {
    expect(SITE_BASE).toBe(base);
  });
});

describe('SITE_URL', () => {
  test('is an absolute https URL with no trailing slash', () => {
    expect(() => new URL(SITE_URL)).not.toThrow();
    expect(new URL(SITE_URL).protocol).toBe('https:');
    expect(SITE_URL.endsWith('/')).toBe(false);
  });

  test('ends with SITE_BASE', () => {
    expect(SITE_URL.endsWith(SITE_BASE)).toBe(true);
    // ...and contains the base path exactly once, so template literals built on
    // SITE_URL never emit `/bond-app/bond-app/…`.
    expect(SITE_URL.split(SITE_BASE)).toHaveLength(2);
  });

  test('is astro.config.mjs `site` + `base`', () => {
    expect(SITE_URL).toBe(`${site.replace(/\/$/, '')}${base}`);
  });

  test('shares its origin with astro.config.mjs `site`', () => {
    expect(new URL(SITE_URL).origin).toBe(new URL(site).origin);
  });

  test('has SITE_BASE as its pathname', () => {
    expect(new URL(SITE_URL).pathname).toBe(SITE_BASE);
  });
});

describe('locale constants', () => {
  test('match astro.config.mjs i18n locales', () => {
    expect([...LOCALES].sort()).toEqual([...astroConfig.i18n!.locales].sort());
  });

  test('DEFAULT_LOCALE matches astro.config.mjs i18n defaultLocale', () => {
    expect(DEFAULT_LOCALE).toBe(astroConfig.i18n!.defaultLocale);
  });

  test('every URL carries a locale prefix, including the default one', () => {
    // Canonicals are built as `${SITE_URL}/${locale}${pathname}` unconditionally,
    // which is only correct while the default locale is prefixed too.
    expect(astroConfig.i18n!.routing).toMatchObject({ prefixDefaultLocale: true });
  });
});

describe('trailing slash policy', () => {
  test('astro.config.mjs enforces trailing slashes', () => {
    // The trailing-slash assertions in url-construction.test.ts only describe the
    // deployed reality while this stays 'always'.
    expect(astroConfig.trailingSlash).toBe('always');
  });

  test('directory build format keeps page URLs slash-terminated', () => {
    expect(astroConfig.build?.format).toBe('directory');
  });
});
