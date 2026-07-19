#!/usr/bin/env node
// Post-build smoke test: confirms every page under src/pages produced output in
// dist/, and that internal <a href> targets rendered by Nav/Footer/LanguageSwitcher
// resolve to real files in dist/. Run after `astro build`.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGES_DIR = path.join(ROOT, 'src', 'pages');
const DIST_DIR = path.join(ROOT, 'dist');
const COMPONENTS = ['Nav.astro', 'Footer.astro', 'LanguageSwitcher.astro'].map((f) =>
  path.join(ROOT, 'src', 'components', f)
);
const SITE_CONFIG = path.join(ROOT, 'src', 'config', 'site.ts');

const failures = [];
const fail = (msg) => failures.push(msg);

if (!existsSync(DIST_DIR)) {
  console.error('dist/ not found — run `npm run build` before the smoke test.');
  process.exit(1);
}

async function walkAstroFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkAstroFiles(full)));
    } else if (entry.name.endsWith('.astro')) {
      files.push(full);
    }
  }
  return files;
}

// Mirrors Astro's `build.format: 'directory'` + `trailingSlash: 'always'` output layout.
function pageToDistFile(relPath) {
  const withoutExt = relPath.replace(/\.astro$/, '');
  if (withoutExt === '404') return '404.html';
  if (withoutExt === 'index' || withoutExt.endsWith('/index')) return `${withoutExt}.html`;
  return `${withoutExt}/index.html`;
}

function urlPathToDistFile(urlPath) {
  const trimmed = urlPath.replace(/^\/+/, '');
  if (trimmed === '' || urlPath.endsWith('/')) return path.join(trimmed, 'index.html');
  return trimmed;
}

// --- 1. Every src/pages/**/*.astro file produced non-empty output in dist/ ---

const pageFiles = await walkAstroFiles(PAGES_DIR);
if (pageFiles.length === 0) fail('No .astro files found under src/pages — pages discovery is broken.');

for (const abs of pageFiles) {
  const rel = path.relative(PAGES_DIR, abs);
  const distRel = pageToDistFile(rel);
  const distAbs = path.join(DIST_DIR, distRel);
  if (!existsSync(distAbs)) {
    fail(`Missing build output for src/pages/${rel} -> expected dist/${distRel}`);
    continue;
  }
  if (statSync(distAbs).size === 0) {
    fail(`Build output for src/pages/${rel} is empty: dist/${distRel}`);
  }
}

// --- 2. Internal <a href> targets in Nav/Footer/LanguageSwitcher resolve in dist/ ---

const siteSrc = readFileSync(SITE_CONFIG, 'utf8');
const siteBaseMatch = siteSrc.match(/export const SITE_BASE = '([^']+)'/);
const localesMatch = siteSrc.match(/export const LOCALES: Locale\[\] = \[([^\]]+)\]/);
if (!siteBaseMatch) fail('Could not find SITE_BASE in src/config/site.ts');
if (!localesMatch) fail('Could not find LOCALES in src/config/site.ts');

const SITE_BASE = siteBaseMatch?.[1] ?? '';
const LOCALES = localesMatch ? [...localesMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : [];

// Discover the concrete `pathname="..."` values pages pass into the layouts, so the
// LanguageSwitcher's `${pathname}` template is checked against real routes, not guesses.
const PATHNAMES = [
  ...new Set(
    pageFiles
      .map((f) => readFileSync(f, 'utf8'))
      .flatMap((src) => [...src.matchAll(/pathname="([^"]+)"/g)].map((m) => m[1]))
  ),
];
if (PATHNAMES.length === 0) fail('Could not discover any pathname="..." literals under src/pages.');

function expandTemplate(template) {
  let candidates = [template];
  if (template.includes('${SITE_BASE}')) {
    candidates = candidates.map((c) => c.replaceAll('${SITE_BASE}', SITE_BASE));
  }
  if (template.includes('${locale}')) {
    candidates = candidates.flatMap((c) => LOCALES.map((l) => c.replaceAll('${locale}', l)));
  }
  if (template.includes('${pathname}')) {
    candidates = candidates.flatMap((c) => PATHNAMES.map((p) => c.replaceAll('${pathname}', p)));
  }
  return candidates;
}

for (const componentPath of COMPONENTS) {
  const name = path.basename(componentPath);
  const src = readFileSync(componentPath, 'utf8');

  // hrefs are usually built as `const fooHref = \`...\`` in frontmatter, then
  // referenced as href={fooHref} — so resolve variable references back to their
  // template literal before treating inline `href={\`...\`}` / href="..." as-is.
  const varTemplates = new Map(
    [...src.matchAll(/const (\w+)\s*=\s*`([^`]*)`;/g)].map((m) => [m[1], m[2]])
  );

  const hrefs = [
    ...[...src.matchAll(/href=\{`([^`]*)`\}/g)].map((m) => m[1]),
    ...[...src.matchAll(/href="([^"]*)"/g)].map((m) => m[1]),
    ...[...src.matchAll(/href=\{(\w+)\}/g)].map((m) => {
      const template = varTemplates.get(m[1]);
      if (!template) fail(`${name}: href={${m[1]}} does not resolve to a known template literal.`);
      return template;
    }),
  ].filter(Boolean);
  if (hrefs.length === 0) {
    fail(`No href attributes found in ${name} — component may have changed shape.`);
    continue;
  }

  for (const template of hrefs) {
    if (template.startsWith('#')) {
      // In-page anchor: confirm the target id is rendered on the homepages.
      const id = template.slice(1);
      const targets = LOCALES.map((l) => path.join(DIST_DIR, l, 'index.html')).filter(existsSync);
      const found = targets.some((f) => readFileSync(f, 'utf8').includes(`id="${id}"`));
      if (!found) fail(`${name}: anchor target #${id} not found on any locale homepage in dist/`);
      continue;
    }
    if (/^https?:\/\//.test(template) && !template.startsWith(SITE_BASE)) {
      continue; // external link, out of scope for a dist/ existence check
    }

    for (const concrete of expandTemplate(template)) {
      if (!concrete.startsWith(SITE_BASE)) continue; // not an internal site path
      const urlPath = concrete.slice(SITE_BASE.length) || '/';
      const distRel = urlPathToDistFile(urlPath);
      const distAbs = path.join(DIST_DIR, distRel);
      if (!existsSync(distAbs)) {
        fail(`${name}: href "${template}" -> "${concrete}" has no matching file at dist/${distRel}`);
      }
    }
  }
}

// --- Report ---

if (failures.length > 0) {
  console.error(`✗ Route/link smoke test failed with ${failures.length} issue(s):\n`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(
  `✓ Route/link smoke test passed (${pageFiles.length} pages, ${COMPONENTS.length} components checked).`
);
