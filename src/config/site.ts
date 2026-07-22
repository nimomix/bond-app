export const SITE_NAME = 'Bond';
export const SITE_URL = 'https://nimomix.github.io/bond-app';
export const SITE_BASE = '/bond-app';
export const COPYRIGHT_YEAR = 2026;

// Analytics — GoatCounter (free tier, cookieless, no consent banner required).
// Set PUBLIC_GOATCOUNTER_CODE at build time to your GoatCounter code (the
// "<code>" in https://<code>.goatcounter.com) to enable analytics. When unset
// no script is emitted and zero requests are made, so local/dev builds and any
// deploy without the variable stay completely tracking-free.
export const GOATCOUNTER_CODE: string = import.meta.env.PUBLIC_GOATCOUNTER_CODE ?? '';

// Until full Hebrew translation ships in v1.1, the EN/HE switcher is hidden.
// Flip to `true` once src/i18n/he.json contains real translations.
export const ENABLE_HEBREW_SWITCHER = false;

export type Locale = 'en' | 'he';
export const LOCALES: Locale[] = ['en', 'he'];
export const DEFAULT_LOCALE: Locale = 'en';
