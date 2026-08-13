export const SITE_NAME = 'Bond';
export const SITE_URL = 'https://nimomix.github.io/bond-app';
export const SITE_BASE = '/bond-app';
export const COPYRIGHT_YEAR = 2026;

// src/i18n/he.json is still mostly "TBD", so the Hebrew pages are kept out of
// reach: no EN/HE switcher, no locale-sniffing redirect to /he/, no `he`
// hreflang, no /he/ URLs in the sitemap, and the pages themselves are noindex.
// The pages stay built so flipping this to `true` — once he.json contains real
// translations — turns Hebrew back on everywhere in one move.
export const ENABLE_HEBREW = false;

export type Locale = 'en' | 'he';
export const LOCALES: Locale[] = ['en', 'he'];
export const DEFAULT_LOCALE: Locale = 'en';
