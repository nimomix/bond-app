import { beforeEach, describe, expect, it, vi } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';

async function renderSwitcher(props: { locale: 'en' | 'he'; pathname: string }) {
  const { default: LanguageSwitcher } = await import('./LanguageSwitcher.astro');
  const container = await AstroContainer.create();
  return container.renderToString(LanguageSwitcher, { props });
}

describe('LanguageSwitcher', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('renders nothing when ENABLE_HEBREW_SWITCHER is false', async () => {
    vi.doMock('../config/site', async () => {
      const actual = await vi.importActual<typeof import('../config/site')>('../config/site');
      return { ...actual, ENABLE_HEBREW_SWITCHER: false };
    });

    const html = await renderSwitcher({ locale: 'en', pathname: '/' });

    expect(html.trim()).toBe('');
  });

  it('renders en/he hrefs prefixed with SITE_BASE + pathname, with aria-current on the active locale (en active)', async () => {
    vi.doMock('../config/site', async () => {
      const actual = await vi.importActual<typeof import('../config/site')>('../config/site');
      return { ...actual, ENABLE_HEBREW_SWITCHER: true };
    });

    const html = await renderSwitcher({ locale: 'en', pathname: '/about/' });

    expect(html).toContain('href="/bond-app/en/about/"');
    expect(html).toContain('href="/bond-app/he/about/"');
    expect(html).toMatch(/href="\/bond-app\/en\/about\/" aria-current="page"/);
    expect(html).not.toMatch(/href="\/bond-app\/he\/about\/" aria-current="page"/);
  });

  it('renders aria-current on the active locale (he active)', async () => {
    vi.doMock('../config/site', async () => {
      const actual = await vi.importActual<typeof import('../config/site')>('../config/site');
      return { ...actual, ENABLE_HEBREW_SWITCHER: true };
    });

    const html = await renderSwitcher({ locale: 'he', pathname: '/pricing/' });

    expect(html).toContain('href="/bond-app/en/pricing/"');
    expect(html).toContain('href="/bond-app/he/pricing/"');
    expect(html).toMatch(/href="\/bond-app\/he\/pricing\/" aria-current="page"/);
    expect(html).not.toMatch(/href="\/bond-app\/en\/pricing\/" aria-current="page"/);
  });
});
