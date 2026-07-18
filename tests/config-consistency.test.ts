import { describe, expect, it } from 'vitest';
import astroConfig from '../astro.config.mjs';
import { LOCALES, SITE_BASE, SITE_URL } from '../src/config/site.ts';

// Guards against astro.config.mjs and src/config/site.ts drifting apart —
// both encode the same deployed URL/base/locales but have no shared source.

const stripSlashes = (value: string) => value.replace(/^\/+|\/+$/g, '');

describe('astro.config.mjs / site.ts consistency', () => {
  const base = astroConfig.base ?? '/';

  it('agrees on the base path', () => {
    expect(
      stripSlashes(base),
      `astro.config.mjs base (${base}) must match site.ts SITE_BASE (${SITE_BASE})`
    ).toBe(stripSlashes(SITE_BASE));
  });

  it('agrees on the full site URL', () => {
    const resolved = new URL(base, astroConfig.site).href.replace(/\/+$/, '');
    const expected = SITE_URL.replace(/\/+$/, '');
    expect(
      resolved,
      `astro.config.mjs site+base (${resolved}) must match site.ts SITE_URL (${expected})`
    ).toBe(expected);
  });

  it('agrees on the supported locales', () => {
    const astroLocales = new Set(astroConfig.i18n?.locales ?? []);
    const siteLocales = new Set(LOCALES);
    expect(
      astroLocales,
      `astro.config.mjs i18n.locales (${[...astroLocales]}) must set-equal site.ts LOCALES (${[...siteLocales]})`
    ).toEqual(siteLocales);
  });
});
