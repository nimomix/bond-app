// Smoke test: every locale/legal page must actually be emitted by `astro build`.
// A typo in a page path or in astro.config.mjs's i18n routing would otherwise only
// surface via manual browsing (or a broken link in production).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const rootDir = path.resolve(fileURLToPath(import.meta.url), '../..');
const distDir = path.join(rootDir, 'dist');

const LOCALES = ['en', 'he'];
const LOCALE_PAGES = ['index.html', 'privacy/index.html', 'terms/index.html'];

const EXPECTED_ROUTES = [
  'index.html',
  '404.html',
  ...LOCALES.flatMap((locale) => LOCALE_PAGES.map((page) => `${locale}/${page}`)),
];

test('dist/ exists (run `npm run build` first)', () => {
  assert.ok(existsSync(distDir), `expected build output at ${distDir}`);
});

for (const route of EXPECTED_ROUTES) {
  test(`dist/${route} is emitted by the build`, () => {
    const filePath = path.join(distDir, route);
    assert.ok(existsSync(filePath), `missing expected route: dist/${route}`);
    assert.ok(statSync(filePath).isFile(), `dist/${route} is not a file`);

    const html = readFileSync(filePath, 'utf-8');
    assert.match(html, /<!doctype html>/i, `dist/${route} does not look like an HTML page`);
  });
}
