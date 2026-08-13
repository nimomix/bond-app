// astro.config.mjs
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { ENABLE_HEBREW, SITE_BASE } from './src/config/site';

export default defineConfig({
  site: 'https://nimomix.github.io',
  base: '/bond-app',
  trailingSlash: 'always',
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'he'],
    routing: {
      prefixDefaultLocale: true,
    },
  },
  integrations: [
    sitemap({
      // While the Hebrew pages are placeholders, keep /he/ out of the sitemap
      // entirely so Google can't index it as Bond's Hebrew presence.
      filter: (page) => ENABLE_HEBREW || !new URL(page).pathname.startsWith(`${SITE_BASE}/he/`),
      i18n: {
        defaultLocale: 'en',
        locales: ENABLE_HEBREW ? { en: 'en', he: 'he' } : { en: 'en' },
      },
    }),
  ],
  build: {
    format: 'directory',
  },
});
