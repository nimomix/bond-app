import { experimental_AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { LOCALES, SITE_BASE } from '../config/site';
import Footer from './Footer.astro';

describe('Footer links', () => {
  for (const locale of LOCALES) {
    it(`builds home/privacy/terms hrefs with SITE_BASE, the "${locale}" segment, and a trailing slash`, async () => {
      const container = await experimental_AstroContainer.create();
      const html = await container.renderToString(Footer, {
        props: { locale, pathname: '/' },
      });

      expect(html).toContain(`href="${SITE_BASE}/${locale}/"`);
      expect(html).toContain(`href="${SITE_BASE}/${locale}/privacy/"`);
      expect(html).toContain(`href="${SITE_BASE}/${locale}/terms/"`);
    });
  }
});
