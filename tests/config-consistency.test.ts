import { describe, expect, it } from 'vitest';
import astroConfig from '../astro.config.mjs';
import { LOCALES, SITE_BASE, SITE_URL } from '../src/config/site.ts';

// Smoke test for part 2 (bond-web-015 follow-up): confirms the real config
// objects resolve and records the exact shapes part 2's consistency checks
// will assert on.
//
// astro.config.mjs default-exports the object returned by defineConfig():
//   astroConfig.site               -> string, e.g. 'https://nimomix.github.io'
//   astroConfig.base               -> string, e.g. '/bond-app'
//   astroConfig.i18n.locales       -> string[], e.g. ['en', 'he']
//
// src/config/site.ts exports plain named consts:
//   SITE_URL   -> string, e.g. 'https://nimomix.github.io/bond-app'
//   SITE_BASE  -> string, e.g. '/bond-app'
//   LOCALES    -> Locale[], e.g. ['en', 'he']

describe('config-consistency smoke test', () => {
  it('resolves the real astro.config.mjs and site.ts exports with the expected keys', () => {
    expect(astroConfig).toBeTruthy();
    expect(typeof astroConfig.site).toBe('string');
    expect(typeof astroConfig.base).toBe('string');
    expect(Array.isArray(astroConfig.i18n?.locales)).toBe(true);

    expect(typeof SITE_URL).toBe('string');
    expect(typeof SITE_BASE).toBe('string');
    expect(Array.isArray(LOCALES)).toBe(true);
  });
});
