import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeEach, describe, expect, it, vi } from 'vitest';

async function renderSwitcher(props: { locale: 'en' | 'he'; pathname: string }) {
  const { default: LanguageSwitcher } = await import('./LanguageSwitcher.astro');
  const container = await AstroContainer.create();
  return container.renderToString(LanguageSwitcher, { props });
}

describe('LanguageSwitcher / ENABLE_HEBREW_SWITCHER gating', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.doUnmock('../config/site');
  });

  describe('disabled (current default, ENABLE_HEBREW_SWITCHER = false)', () => {
    it('renders nothing', async () => {
      const html = await renderSwitcher({ locale: 'en', pathname: '/' });
      expect(html.trim()).toBe('');
    });

    it('never links to a /he/ route', async () => {
      const html = await renderSwitcher({ locale: 'en', pathname: '/' });
      expect(html).not.toContain('/he');
    });

    it('renders nothing regardless of the current locale or pathname', async () => {
      const html = await renderSwitcher({ locale: 'he', pathname: '/privacy/' });
      expect(html.trim()).toBe('');
      expect(html).not.toContain('/he');
    });
  });

  describe('enabled (ENABLE_HEBREW_SWITCHER = true)', () => {
    beforeEach(() => {
      vi.doMock('../config/site', async () => {
        const actual = await vi.importActual<typeof import('../config/site')>('../config/site');
        return { ...actual, ENABLE_HEBREW_SWITCHER: true };
      });
    });

    it('links to both /en/ and /he/ for the current pathname', async () => {
      const html = await renderSwitcher({ locale: 'en', pathname: '/privacy/' });
      expect(html).toContain('/bond-app/en/privacy/');
      expect(html).toContain('/bond-app/he/privacy/');
    });

    it('marks the active locale link with aria-current="page"', async () => {
      const enActive = await renderSwitcher({ locale: 'en', pathname: '/' });
      expect(enActive).toMatch(/<a href="\/bond-app\/en\/"[^>]*aria-current="page"/);
      expect(enActive).not.toMatch(/<a href="\/bond-app\/he\/"[^>]*aria-current="page"/);

      const heActive = await renderSwitcher({ locale: 'he', pathname: '/' });
      expect(heActive).toMatch(/<a href="\/bond-app\/he\/"[^>]*aria-current="page"/);
      expect(heActive).not.toMatch(/<a href="\/bond-app\/en\/"[^>]*aria-current="page"/);
    });
  });
});
