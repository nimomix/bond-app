// tests/url-construction.test.ts
// Bond ships to a project page (https://nimomix.github.io/bond-app/), so every URL the
// <head> emits has to be absolute, trailing-slashed and carry the `/bond-app/` base
// exactly once. These tests render the real layout for each locale x pathname pair and
// assert on the markup, not on the template literals that produced it.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, test } from 'vitest';
import BaseLayout from '../src/layouts/BaseLayout.astro';
import { LOCALES, SITE_BASE, SITE_URL, type Locale } from '../src/config/site';
import { countOccurrences, renderToDocument } from './helpers/render';

const PATHNAMES = ['/', '/privacy/', '/terms/'] as const;
const BASE_SEGMENT = `${SITE_BASE}/`;
const PUBLIC_DIR = new URL('../public/', import.meta.url).pathname;
const PAGES_DIR = new URL('../src/pages/', import.meta.url).pathname;

/** Every indexable URL we emit must be absolute, on-origin, based once and slash-terminated. */
function expectCanonicalShape(url: string | null | undefined): asserts url is string {
  expect(url).toBeTruthy();
  const value = url as string;
  expect(() => new URL(value)).not.toThrow();

  const parsed = new URL(value);
  expect(parsed.origin).toBe(new URL(SITE_URL).origin);
  expect(parsed.protocol).toBe('https:');
  expect(parsed.pathname.startsWith(BASE_SEGMENT)).toBe(true);
  expect(parsed.pathname.endsWith('/')).toBe(true);
  expect(countOccurrences(value, BASE_SEGMENT)).toBe(1);
}

/** Site-relative links (nav, switcher, assets) carry the base path, not the origin. */
function expectBaseRelativeShape(href: string | null | undefined): asserts href is string {
  expect(href).toBeTruthy();
  const value = href as string;
  expect(value.startsWith(BASE_SEGMENT)).toBe(true);
  expect(countOccurrences(value, BASE_SEGMENT)).toBe(1);
}

/** Maps a rendered asset href back to the file that has to exist in public/. */
function publicFileFor(href: string): string {
  const pathname = href.startsWith('http') ? new URL(href).pathname : href;
  expect(pathname.startsWith(BASE_SEGMENT)).toBe(true);
  return join(PUBLIC_DIR, pathname.slice(BASE_SEGMENT.length));
}

const combinations = LOCALES.flatMap((locale) =>
  PATHNAMES.map((pathname) => ({ locale, pathname })),
);

describe.each(combinations)('$locale $pathname', ({ locale, pathname }) => {
  let document: Document;
  const expected = `${SITE_URL}/${locale}${pathname}`;

  beforeAll(async () => {
    document = await renderToDocument(BaseLayout, { locale, pathname });
  });

  const head = (selector: string) => document.querySelector(selector);

  test('canonical points at the absolute, based, trailing-slashed page URL', () => {
    const canonical = head('link[rel="canonical"]')?.getAttribute('href');
    expectCanonicalShape(canonical);
    expect(canonical).toBe(expected);
  });

  test('og:url matches the canonical URL', () => {
    const ogUrl = head('meta[property="og:url"]')?.getAttribute('content');
    expectCanonicalShape(ogUrl);
    expect(ogUrl).toBe(expected);
  });

  test('hreflang alternates cover every locale plus x-default', () => {
    const alternates = [...document.querySelectorAll('link[rel="alternate"]')];
    const byLang = new Map(
      alternates.map((link) => [link.getAttribute('hreflang'), link.getAttribute('href')]),
    );

    expect([...byLang.keys()].sort()).toEqual([...LOCALES, 'x-default'].sort());
    for (const alternate of LOCALES) {
      expectCanonicalShape(byLang.get(alternate));
      expect(byLang.get(alternate)).toBe(`${SITE_URL}/${alternate}${pathname}`);
    }
  });

  test('x-default points at the default locale', () => {
    const xDefault = head('link[rel="alternate"][hreflang="x-default"]')?.getAttribute('href');
    expectCanonicalShape(xDefault);
    expect(xDefault).toBe(`${SITE_URL}/en${pathname}`);
  });

  test('the alternate for this locale is the canonical URL (self-referencing)', () => {
    const self = head(`link[rel="alternate"][hreflang="${locale}"]`)?.getAttribute('href');
    expect(self).toBe(head('link[rel="canonical"]')?.getAttribute('href'));
  });

  test('the alternates differ only by locale segment', () => {
    const en = head('link[rel="alternate"][hreflang="en"]')?.getAttribute('href') ?? '';
    const he = head('link[rel="alternate"][hreflang="he"]')?.getAttribute('href') ?? '';
    expect(en).not.toBe(he);
    expect(en.replace('/en/', '/{locale}/')).toBe(he.replace('/he/', '/{locale}/'));
  });

  test('the nav wordmark links to the based locale home', () => {
    const homeHref = document.querySelector('header.nav a.wordmark')?.getAttribute('href');
    expectBaseRelativeShape(homeHref);
    expect(homeHref).toBe(`${SITE_BASE}/${locale}/`);
    expect(homeHref?.endsWith('/')).toBe(true);
  });

  test('the document declares the locale and its direction', () => {
    const html = document.querySelector('html');
    expect(html?.getAttribute('lang')).toBe(locale);
    expect(html?.getAttribute('dir')).toBe(locale === 'he' ? 'rtl' : 'ltr');
    expect(head('meta[property="og:locale"]')?.getAttribute('content')).toBe(
      locale === 'he' ? 'he_IL' : 'en_US',
    );
  });
});

describe('head assets', () => {
  let document: Document;

  beforeAll(async () => {
    document = await renderToDocument(BaseLayout, { locale: 'en' as Locale, pathname: '/' });
  });

  const assetCases = () => [
    {
      name: 'favicon',
      href: document.querySelector('link[rel="icon"]')?.getAttribute('href'),
      absolute: false,
    },
    {
      name: 'apple-touch-icon',
      href: document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href'),
      absolute: false,
    },
    {
      name: 'og:image',
      href: document.querySelector('meta[property="og:image"]')?.getAttribute('content'),
      absolute: true,
    },
  ];

  test('every icon and og:image href carries the base path exactly once', () => {
    for (const asset of assetCases()) {
      expect(asset.href, `${asset.name} href`).toBeTruthy();
      expect(countOccurrences(asset.href as string, BASE_SEGMENT), `${asset.name} href`).toBe(1);
    }
  });

  test('icons are base-relative and og:image is absolute', () => {
    for (const asset of assetCases()) {
      if (asset.absolute) {
        expect(() => new URL(asset.href as string)).not.toThrow();
        expect(new URL(asset.href as string).origin).toBe(new URL(SITE_URL).origin);
      } else {
        expectBaseRelativeShape(asset.href);
      }
    }
  });

  test('every referenced asset exists as a file under public/', () => {
    for (const asset of assetCases()) {
      const file = publicFileFor(asset.href as string);
      expect(existsSync(file), `${asset.name} -> ${file}`).toBe(true);
      expect(statSync(file).isFile(), `${asset.name} -> ${file}`).toBe(true);
    }
  });
});

describe('page pathname props', () => {
  const pageFiles = readdirSync(PAGES_DIR, { recursive: true, encoding: 'utf8' })
    .filter((entry) => entry.endsWith('.astro'))
    .map((entry) => join(PAGES_DIR, entry));

  test('finds the locale pages', () => {
    expect(pageFiles.length).toBeGreaterThanOrEqual(6);
  });

  test.each(pageFiles)('%s passes a trailing-slashed pathname', (file) => {
    const source = readFileSync(file, 'utf8');
    const pathnames = [...source.matchAll(/pathname="([^"]*)"/g)].map((match) => match[1]);

    for (const pathname of pathnames) {
      expect(pathname.startsWith('/'), `${file}: ${pathname}`).toBe(true);
      expect(pathname.endsWith('/'), `${file}: ${pathname}`).toBe(true);
    }
  });

  test('the pathnames under test are the ones the site actually ships', () => {
    const shipped = new Set(
      pageFiles.flatMap((file) =>
        [...readFileSync(file, 'utf8').matchAll(/pathname="([^"]*)"/g)].map((match) => match[1]),
      ),
    );
    expect([...shipped].sort()).toEqual([...PATHNAMES].sort());
  });
});
