// Smoke tests for the 404 and legal (privacy/terms) pages in both locales.
// Builds the site, serves it with `astro preview`, and asserts each route
// responds with the right status and rendered text — with no raw i18n keys
// or interpolation failures leaking into the HTML.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const astroBin = path.join(rootDir, 'node_modules', '.bin', 'astro');
const { default: astroConfig } = await import(path.join(rootDir, 'astro.config.mjs'));
const BASE = astroConfig.base ?? '';
const PORT = 4949;
const ORIGIN = `http://localhost:${PORT}`;

// Strings that would only appear in rendered HTML if i18n lookup or
// interpolation failed — a raw key path, a stringified object, or JS's
// own "undefined" leaking into text content.
const LEAK_PATTERNS = [
  /\blegal\.(privacy|terms)\.(title|body)\b/,
  /\blegal\.draftBanner\b/,
  /\[object Object\]/,
  /\bundefined\b/,
];

function assertNoKeyLeakage(html, label) {
  for (const pattern of LEAK_PATTERNS) {
    assert.doesNotMatch(html, pattern, `${label}: found leaked i18n artifact matching ${pattern}`);
  }
}

function extractTag(html, tag) {
  const match = html.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return match ? match[1].trim() : null;
}

function extractAttr(html, tag, attr) {
  const match = html.match(new RegExp(`<${tag}[^>]*\\s${attr}="([^"]*)"`));
  return match ? match[1] : null;
}

let serverProcess;

before(async () => {
  execFileSync(astroBin, ['build'], { cwd: rootDir, stdio: 'inherit' });

  serverProcess = spawn(astroBin, ['preview', '--port', String(PORT)], {
    cwd: rootDir,
    stdio: 'pipe',
  });

  const deadline = Date.now() + 15_000;
  let lastError;
  while (Date.now() < deadline) {
    try {
      await fetch(`${ORIGIN}${BASE}/en/`);
      lastError = undefined;
      break;
    } catch (err) {
      lastError = err;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  if (lastError) throw new Error(`preview server never became ready: ${lastError.message}`);
});

after(async () => {
  serverProcess?.kill();
});

const LEGAL_PAGES = [
  {
    label: 'en/privacy',
    path: `${BASE}/en/privacy/`,
    locale: 'en',
    dir: 'ltr',
    title: 'Privacy Policy — Bond',
    heading: 'Privacy Policy',
    banner: 'Draft — pending legal review.',
  },
  {
    label: 'he/privacy',
    path: `${BASE}/he/privacy/`,
    locale: 'he',
    dir: 'rtl',
    title: 'TBD — Bond',
    heading: 'TBD',
    banner: 'TBD',
  },
  {
    label: 'en/terms',
    path: `${BASE}/en/terms/`,
    locale: 'en',
    dir: 'ltr',
    title: 'Terms of Service — Bond',
    heading: 'Terms of Service',
    banner: 'Draft — pending legal review.',
  },
  {
    label: 'he/terms',
    path: `${BASE}/he/terms/`,
    locale: 'he',
    dir: 'rtl',
    title: 'TBD — Bond',
    heading: 'TBD',
    banner: 'TBD',
  },
];

for (const page of LEGAL_PAGES) {
  test(`${page.label} renders 200 with expected title/heading`, async () => {
    const res = await fetch(`${ORIGIN}${page.path}`);
    assert.equal(res.status, 200, `${page.label}: expected HTTP 200`);

    const html = await res.text();
    assert.equal(extractTag(html, 'title'), page.title, `${page.label}: unexpected <title>`);
    assert.equal(extractTag(html, 'h1'), page.heading, `${page.label}: unexpected <h1>`);
    assert.equal(extractAttr(html, 'html', 'lang'), page.locale, `${page.label}: unexpected lang attribute`);
    assert.equal(extractAttr(html, 'html', 'dir'), page.dir, `${page.label}: unexpected dir attribute`);
    assert.match(html, new RegExp(escapeRegExp(page.banner)), `${page.label}: missing draft banner text`);
    assertNoKeyLeakage(html, page.label);
  });
}

test('404 page renders for an unknown route with expected title/heading', async () => {
  const res = await fetch(`${ORIGIN}${BASE}/this-route-does-not-exist/`);
  assert.equal(res.status, 404, '404 page: expected HTTP 404 for unknown route');

  const html = await res.text();
  assert.equal(extractTag(html, 'title'), 'Not Found — Bond', '404 page: unexpected <title>');
  assert.equal(extractTag(html, 'h1'), '404', '404 page: unexpected <h1>');
  assert.match(html, /This page doesn't exist\./, '404 page: missing body copy');
  assert.match(html, new RegExp(`href="${escapeRegExp(BASE)}/en/"`), '404 page: missing link back home');
  assertNoKeyLeakage(html, '404 page');
});

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
