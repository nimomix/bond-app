import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeEach, describe, expect, test, vi } from 'vitest';

async function renderSwitcher(props: { locale: 'en' | 'he'; pathname: string }) {
  const { default: LanguageSwitcher } = await import('../src/components/LanguageSwitcher.astro');
  const container = await AstroContainer.create();
  return container.renderToString(LanguageSwitcher, { props });
}

describe('LanguageSwitcher.astro', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  test('renders nothing when ENABLE_HEBREW_SWITCHER is false', async () => {
    vi.doMock('../src/config/site', async () => {
      const actual = await vi.importActual<typeof import('../src/config/site')>('../src/config/site');
      return { ...actual, ENABLE_HEBREW_SWITCHER: false };
    });

    const result = await renderSwitcher({ locale: 'en', pathname: '/' });

    expect(result).not.toContain('<nav');
    expect(result).not.toContain('<a ');
  });

  test('renders both hrefs and marks the active locale when enabled', async () => {
    vi.doMock('../src/config/site', async () => {
      const actual = await vi.importActual<typeof import('../src/config/site')>('../src/config/site');
      return { ...actual, ENABLE_HEBREW_SWITCHER: true };
    });

    const { SITE_BASE } = await import('../src/config/site');
    const pathname = '/about/';
    const result = await renderSwitcher({ locale: 'en', pathname });

    expect(result).toContain(`href="${SITE_BASE}/en${pathname}"`);
    expect(result).toContain(`href="${SITE_BASE}/he${pathname}"`);
  });

  test('marks the English link as aria-current when locale is en', async () => {
    vi.doMock('../src/config/site', async () => {
      const actual = await vi.importActual<typeof import('../src/config/site')>('../src/config/site');
      return { ...actual, ENABLE_HEBREW_SWITCHER: true };
    });

    const { SITE_BASE } = await import('../src/config/site');
    const pathname = '/';
    const result = await renderSwitcher({ locale: 'en', pathname });

    const enHref = `${SITE_BASE}/en${pathname}`;
    const heHref = `${SITE_BASE}/he${pathname}`;
    const enLink = extractLinkTag(result, enHref);
    const heLink = extractLinkTag(result, heHref);

    expect(enLink).toContain('aria-current="page"');
    expect(heLink).not.toContain('aria-current="page"');
  });

  test('marks the Hebrew link as aria-current when locale is he', async () => {
    vi.doMock('../src/config/site', async () => {
      const actual = await vi.importActual<typeof import('../src/config/site')>('../src/config/site');
      return { ...actual, ENABLE_HEBREW_SWITCHER: true };
    });

    const { SITE_BASE } = await import('../src/config/site');
    const pathname = '/';
    const result = await renderSwitcher({ locale: 'he', pathname });

    const enHref = `${SITE_BASE}/en${pathname}`;
    const heHref = `${SITE_BASE}/he${pathname}`;
    const enLink = extractLinkTag(result, enHref);
    const heLink = extractLinkTag(result, heHref);

    expect(heLink).toContain('aria-current="page"');
    expect(enLink).not.toContain('aria-current="page"');
  });
});

function extractLinkTag(html: string, href: string): string {
  const match = html.match(new RegExp(`<a[^>]*href="${escapeRegExp(href)}"[^>]*>`));
  if (!match) {
    throw new Error(`No <a> tag found for href="${href}" in: ${html}`);
  }
  return match[0];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
