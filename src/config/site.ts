export const SITE_NAME = 'Bond';
export const SITE_URL = 'https://nimomix.github.io/bond-app';
export const SITE_BASE = '/bond-app';
export const COPYRIGHT_YEAR = 2026;

// Waitlist signup form (Tally / Google Form, free tier). Paste the public form
// URL here to turn the Coming Soon CTA into a real waitlist form that collects
// structured signups. While empty, the CTA falls back to the mailto link below
// so the page never ships a dead button. Setup steps: see "Waitlist form" in README.md.
export const WAITLIST_URL = '';
export const WAITLIST_EMAIL = 'nimoapps25@gmail.com';

// Until full Hebrew translation ships in v1.1, the EN/HE switcher is hidden.
// Flip to `true` once src/i18n/he.json contains real translations.
export const ENABLE_HEBREW_SWITCHER = false;

export type Locale = 'en' | 'he';
export const LOCALES: Locale[] = ['en', 'he'];
export const DEFAULT_LOCALE: Locale = 'en';
