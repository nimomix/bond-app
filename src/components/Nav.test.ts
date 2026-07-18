import { experimental_AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { LOCALES, SITE_BASE } from '../config/site';
import Nav from './Nav.astro';

describe('Nav wordmark href', () => {
  for (const locale of LOCALES) {
    it(`links home with SITE_BASE, the "${locale}" segment, and a trailing slash`, async () => {
      const container = await experimental_AstroContainer.create();
      const html = await container.renderToString(Nav, {
        props: { locale, pathname: '/' },
      });

      expect(html).toContain(`href="${SITE_BASE}/${locale}/"`);
    });
  }
});
