// astro.config.mjs
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { HEBREW_TRANSLATIONS_READY } from './src/config/site.ts';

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
      // The Hebrew pages are still placeholder copy (they render `noindex`), so
      // they stay out of the sitemap until HEBREW_TRANSLATIONS_READY flips.
      filter: (page) => HEBREW_TRANSLATIONS_READY || !/\/he\//.test(page),
      i18n: {
        defaultLocale: 'en',
        locales: HEBREW_TRANSLATIONS_READY ? { en: 'en', he: 'he' } : { en: 'en' },
      },
    }),
  ],
  build: {
    format: 'directory',
  },
});
