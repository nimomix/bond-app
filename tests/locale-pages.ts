// Relative (no leading slash) so they resolve under playwright.config.ts's
// baseURL `/bond-app/` instead of replacing it — see the comment there.
export const LOCALE_PAGES = ['en/', 'en/privacy/', 'en/terms/', 'he/', 'he/privacy/', 'he/terms/'];

export const RTL_PAGES = ['he/', 'he/privacy/', 'he/terms/'];
