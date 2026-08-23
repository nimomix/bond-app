// astro.config.mjs
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { ENABLE_HEBREW_SWITCHER } from './src/config/site.ts';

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
      // While Hebrew is untranslated it stays out of the sitemap entirely.
      i18n: {
        defaultLocale: 'en',
        locales: ENABLE_HEBREW_SWITCHER ? { en: 'en', he: 'he' } : { en: 'en' },
      },
      filter: (page) => ENABLE_HEBREW_SWITCHER || !new URL(page).pathname.startsWith('/bond-app/he/'),
    }),
  ],
  build: {
    format: 'directory',
  },
});
