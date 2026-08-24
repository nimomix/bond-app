// tests/build-output.test.js
//
// Smoke test over the built site in dist/. It is deliberately dependency-free:
// the markup under test is our own, so small focused regexes beat pulling in a
// DOM parser. Run it with `npm test`, which builds first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DIST = join(ROOT, 'dist');

// Read the canonical values straight from src/config/site.ts so the test tracks
// the source of truth instead of duplicating it.
const siteConfig = readFileSync(join(ROOT, 'src/config/site.ts'), 'utf8');
const readConst = (name) => {
  const match = siteConfig.match(new RegExp(`export const ${name} = '([^']*)'`));
  assert.ok(match, `${name} not found in src/config/site.ts`);
  return match[1];
};
const SITE_URL = readConst('SITE_URL');
const SITE_BASE = readConst('SITE_BASE');

assert.ok(
  existsSync(DIST),
  'dist/ is missing — run `npm run build` before the smoke test (`npm test` does this for you).'
);

/** Every page BaseLayout renders, with the locale metadata it must carry. */
const LOCALE_PAGES = [
  { file: 'en/index.html', locale: 'en', dir: 'ltr', pathname: '/' },
  { file: 'en/privacy/index.html', locale: 'en', dir: 'ltr', pathname: '/privacy/' },
  { file: 'en/terms/index.html', locale: 'en', dir: 'ltr', pathname: '/terms/' },
  { file: 'he/index.html', locale: 'he', dir: 'rtl', pathname: '/' },
  { file: 'he/privacy/index.html', locale: 'he', dir: 'rtl', pathname: '/privacy/' },
  { file: 'he/terms/index.html', locale: 'he', dir: 'rtl', pathname: '/terms/' },
];

/** Standalone pages that are not built from BaseLayout. */
const EXTRA_PAGES = ['index.html', '404.html'];

function walkHtml(dir, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, acc);
    else if (entry.name.endsWith('.html')) acc.push(posix.relative(DIST, full));
  }
  return acc;
}

const html = (relPath) => readFileSync(join(DIST, relPath), 'utf8');
const matchAll = (source, re) => [...source.matchAll(re)];

/** Pull `<link rel="…">` tags out of a document as {rel, hreflang, href}. */
function links(doc) {
  return matchAll(doc, /<link\b[^>]*>/gi).map((m) => {
    const tag = m[0];
    const attr = (name) => tag.match(new RegExp(`\\b${name}="([^"]*)"`, 'i'))?.[1];
    return { rel: attr('rel'), hreflang: attr('hreflang'), href: attr('href') };
  });
}

test('dist/ contains every expected route and the sitemap', () => {
  for (const { file } of LOCALE_PAGES) {
    assert.ok(existsSync(join(DIST, file)), `missing built page dist/${file}`);
  }
  for (const file of [...EXTRA_PAGES, 'sitemap-index.xml']) {
    assert.ok(existsSync(join(DIST, file)), `missing dist/${file}`);
  }
  for (const dir of ['en', 'he', 'en/privacy', 'en/terms', 'he/privacy', 'he/terms']) {
    assert.ok(statSync(join(DIST, dir)).isDirectory(), `dist/${dir}/ is not a directory`);
  }
});

test('every HTML page has exactly one <title>', () => {
  for (const file of walkHtml(DIST)) {
    const titles = matchAll(html(file), /<title[^>]*>/gi);
    assert.equal(titles.length, 1, `dist/${file} has ${titles.length} <title> tags, expected 1`);
  }
});

for (const page of LOCALE_PAGES) {
  test(`${page.file} declares lang="${page.locale}" dir="${page.dir}"`, () => {
    const openingTag = html(page.file).match(/<html\b[^>]*>/i)?.[0];
    assert.ok(openingTag, `dist/${page.file} has no <html> tag`);
    assert.match(openingTag, new RegExp(`\\blang="${page.locale}"`));
    assert.match(openingTag, new RegExp(`\\bdir="${page.dir}"`));
  });

  test(`${page.file} has one canonical and three hreflang links`, () => {
    const all = links(html(page.file));

    const canonical = all.filter((l) => l.rel === 'canonical');
    assert.equal(canonical.length, 1, `expected 1 canonical in dist/${page.file}`);
    assert.equal(canonical[0].href, `${SITE_URL}/${page.locale}${page.pathname}`);

    const alternates = all.filter((l) => l.rel === 'alternate' && l.hreflang);
    assert.equal(
      alternates.length,
      3,
      `expected 3 hreflang links in dist/${page.file}, got ${alternates.length}`
    );
    assert.deepEqual(
      Object.fromEntries(alternates.map((l) => [l.hreflang, l.href])),
      {
        en: `${SITE_URL}/en${page.pathname}`,
        he: `${SITE_URL}/he${page.pathname}`,
        'x-default': `${SITE_URL}/en${page.pathname}`,
      }
    );
  });
}

/**
 * Map a href/src to the dist file it should resolve to.
 * Returns null for anything that does not point at our own build.
 */
function toDistPath(url, fromPage) {
  const bare = url.split('#')[0].split('?')[0].trim();
  if (bare === '') return null; // same-page anchor

  let path;
  if (bare.startsWith(SITE_URL)) {
    path = bare.slice(SITE_URL.length) || '/';
  } else if (/^[a-z][a-z0-9+.-]*:/i.test(bare) || bare.startsWith('//')) {
    return null; // https:, mailto:, tel:, data:, protocol-relative — all external
  } else if (bare.startsWith('/')) {
    if (bare !== SITE_BASE && !bare.startsWith(`${SITE_BASE}/`)) {
      return { drift: bare }; // root-relative but outside the configured base
    }
    path = bare.slice(SITE_BASE.length) || '/';
  } else {
    path = posix.resolve('/', posix.dirname(`/${fromPage}`), bare);
    if (bare.endsWith('/') && !path.endsWith('/')) path += '/';
  }

  return { file: path.endsWith('/') ? `${path.slice(1)}index.html` : path.slice(1) };
}

test('every internal href/src resolves to a real file in dist/', () => {
  const broken = [];

  for (const page of walkHtml(DIST)) {
    const doc = html(page);
    for (const [, attr, url] of matchAll(doc, /\b(href|src)="([^"]*)"/gi)) {
      const target = toDistPath(url, page);
      if (target === null) continue;
      if (target.drift) {
        broken.push(`dist/${page}: ${attr}="${url}" is not under base "${SITE_BASE}"`);
      } else if (!existsSync(join(DIST, target.file))) {
        broken.push(`dist/${page}: ${attr}="${url}" → missing dist/${target.file}`);
      }
    }
  }

  assert.deepEqual(broken, [], `unresolved internal links:\n  ${broken.join('\n  ')}`);
});

test('the ld+json block on the English home page is valid and matches SITE_URL', () => {
  const blocks = matchAll(
    html('en/index.html'),
    /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi
  );
  assert.equal(blocks.length, 1, 'expected exactly 1 ld+json block on dist/en/index.html');

  let data;
  assert.doesNotThrow(() => {
    data = JSON.parse(blocks[0][1]);
  }, 'ld+json block is not valid JSON');

  assert.equal(data['@context'], 'https://schema.org');
  assert.equal(data['@type'], 'MobileApplication');
  assert.equal(data.url, `${SITE_URL}/en/`);
  assert.equal(data.image, `${SITE_URL}/brand/og-image.png`);
});
