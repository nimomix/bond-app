export const SITE_NAME = 'Bond';
export const SITE_URL = 'https://nimomix.github.io/bond-app';
export const SITE_BASE = '/bond-app';
export const COPYRIGHT_YEAR = 2026;

// src/i18n/he.json is still mostly placeholder ("TBD") copy. While this is
// `false` the /he/ pages are still built (so they can be previewed), but they
// are kept out of search: `noindex`, no hreflang alternates pointing at them,
// and excluded from the generated sitemap. The EN/HE switcher stays hidden too.
// Flip to `true` once src/i18n/he.json contains real translations.
export const HEBREW_TRANSLATIONS_READY = false;

// Until full Hebrew translation ships in v1.1, the EN/HE switcher is hidden.
export const ENABLE_HEBREW_SWITCHER = HEBREW_TRANSLATIONS_READY;

export type Locale = 'en' | 'he';
export const LOCALES: Locale[] = ['en', 'he'];
export const DEFAULT_LOCALE: Locale = 'en';
