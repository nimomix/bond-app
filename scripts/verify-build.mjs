#!/usr/bin/env node
// Post-build smoke test: assert every locale page (and 404) actually rendered
// into dist/. Catches a page silently failing to generate — e.g. a broken
// route, a removed locale, or an Astro config regression.
import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

// Keep this list in sync with astro.config.mjs (locales) and src/pages/.
const required = [
  'index.html',
  '404.html',
  'en/index.html',
  'en/privacy/index.html',
  'en/terms/index.html',
  'he/index.html',
  'he/privacy/index.html',
  'he/terms/index.html',
];

const missing = [];
for (const rel of required) {
  try {
    await access(join(dist, rel));
  } catch {
    missing.push(rel);
  }
}

if (missing.length > 0) {
  console.error(`\n✗ Build smoke test failed — ${missing.length} expected page(s) missing from dist/:`);
  for (const rel of missing) console.error(`    dist/${rel}`);
  console.error('\nEvery locale page must render. Did a route or locale silently fail to build?\n');
  process.exit(1);
}

console.log(`✓ Build smoke test passed — all ${required.length} expected pages present in dist/.`);
