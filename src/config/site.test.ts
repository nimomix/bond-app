import { describe, expect, it } from 'vitest';
import { LOCALES, SITE_BASE, localizedHref } from './site';

describe('localizedHref', () => {
  it('includes SITE_BASE as a prefix', () => {
    expect(localizedHref('en', '/')).toMatch(new RegExp(`^${SITE_BASE}/`));
  });

  it('inserts the correct locale segment for each supported locale', () => {
    for (const locale of LOCALES) {
      expect(localizedHref(locale, '/')).toBe(`${SITE_BASE}/${locale}/`);
    }
  });

  it('places the locale segment directly after SITE_BASE', () => {
    expect(localizedHref('en', '/privacy/')).toBe(`${SITE_BASE}/en/privacy/`);
    expect(localizedHref('he', '/terms/')).toBe(`${SITE_BASE}/he/terms/`);
  });

  it('preserves a trailing slash for the home path', () => {
    expect(localizedHref('en', '/')).toMatch(/\/$/);
    expect(localizedHref('he', '/')).toMatch(/\/$/);
  });

  it('preserves a trailing slash for nested paths', () => {
    expect(localizedHref('en', '/privacy/')).toMatch(/\/$/);
    expect(localizedHref('en', '/terms/')).toMatch(/\/$/);
  });

  it('does not duplicate or drop slashes at the SITE_BASE/locale boundary', () => {
    expect(localizedHref('en', '/')).not.toContain('//en');
    expect(localizedHref('en', '/')).not.toBe(`${SITE_BASE}en/`);
  });

  it('round-trips an arbitrary nested pathname unchanged aside from the prefix', () => {
    const pathname = '/some/deep/page/';
    expect(localizedHref('en', pathname)).toBe(`${SITE_BASE}/en${pathname}`);
  });
});
