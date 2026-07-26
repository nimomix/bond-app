#!/usr/bin/env node
// Crawls the built `dist/` output and validates every <a>/<link> href:
//  - internal, SITE_BASE-prefixed paths resolve to a real file in dist/
//  - #anchor fragments (same-page or cross-page) match an existing id=
//  - external links (e.g. the footer's nimomix.github.io/#about) respond
//    and, if they carry a fragment, contain a matching id/name
//
// Usage: node scripts/check-links.mjs [--skip-external] [--strict-external]
// Requires `npm run build` to have produced dist/ already.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(import.meta.url), '..', '..');
const DIST = join(ROOT, 'dist');

const args = process.argv.slice(2);
const skipExternal = args.includes('--skip-external');
const strictExternal = args.includes('--strict-external');

const siteConfigSrc = readFileSync(join(ROOT, 'src/config/site.ts'), 'utf8');
const SITE_URL = siteConfigSrc.match(/SITE_URL\s*=\s*'([^']+)'/)[1];
const SITE_BASE = siteConfigSrc.match(/SITE_BASE\s*=\s*'([^']+)'/)[1];

if (!existsSync(DIST)) {
  console.error('dist/ not found — run `npm run build` first.');
  process.exit(1);
}

const HREF_RE = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
const ID_RE = /\bid\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
const LINK_TAG_RE = /<link\b[^>]*>/gi;

function extractAll(re, html) {
  const out = [];
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(html))) out.push((m[1] ?? m[2]).replace(/&amp;/g, '&'));
  return out;
}

// <link rel="preconnect"> hrefs are connection hints, not navigable resources —
// fetching them isn't meaningful (they commonly 404 at the bare origin).
function preconnectHrefs(html) {
  const skip = new Set();
  for (const tag of html.match(LINK_TAG_RE) || []) {
    if (!/\brel\s*=\s*["']preconnect["']/i.test(tag)) continue;
    const hrefMatch = tag.match(/\bhref\s*=\s*"([^"]*)"|\bhref\s*=\s*'([^']*)'/i);
    if (hrefMatch) skip.add((hrefMatch[1] ?? hrefMatch[2]).replace(/&amp;/g, '&'));
  }
  return skip;
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function rel(filePath) {
  return relative(DIST, filePath) || '.';
}

function resolveDistFile(urlPath) {
  const cleaned = urlPath.split('?')[0];
  const target = join(DIST, cleaned);
  return cleaned === '' || cleaned.endsWith('/') ? join(target, 'index.html') : target;
}

function hasAnchor(html, fragment) {
  const escaped = fragment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b(?:id|name)\\s*=\\s*(?:"${escaped}"|'${escaped}')`, 'i').test(html);
}

const pages = new Map(); // dist file path -> { html, ids }
for (const filePath of walk(DIST)) {
  const html = readFileSync(filePath, 'utf8');
  pages.set(filePath, { html, ids: new Set(extractAll(ID_RE, html)) });
}

const internalErrors = [];
const externalIssues = [];
const externalCache = new Map();

async function fetchExternal(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { signal: controller.signal, redirect: 'follow' });
    if (!res.ok) return { ok: false, error: `responded ${res.status}` };
    const html = (res.headers.get('content-type') || '').includes('html') ? await res.text() : null;
    return { ok: true, html };
  } catch (err) {
    return { ok: false, error: `fetch failed (${err.message})` };
  } finally {
    clearTimeout(timeout);
  }
}

async function checkExternal(url, fragment, sourceFilePath) {
  if (skipExternal) return;
  if (!externalCache.has(url)) externalCache.set(url, fetchExternal(url));
  const result = await externalCache.get(url);
  if (!result.ok) {
    externalIssues.push(`${rel(sourceFilePath)}: external link "${url}" ${result.error}`);
    return;
  }
  if (!fragment) return;
  if (result.html == null) {
    externalIssues.push(`${rel(sourceFilePath)}: external link "${url}#${fragment}" — response wasn't HTML, couldn't verify the fragment`);
  } else if (!hasAnchor(result.html, fragment)) {
    externalIssues.push(`${rel(sourceFilePath)}: external link "${url}#${fragment}" — target has no id/name="${fragment}"`);
  }
}

function checkInternal(urlPath, fragment, sourceFilePath) {
  const distFile = resolveDistFile(urlPath);
  if (!existsSync(distFile)) {
    internalErrors.push(`${rel(sourceFilePath)}: link to "${urlPath}" has no matching file in dist/ (expected ${rel(distFile)})`);
    return;
  }
  if (!fragment) return;
  const target = pages.get(distFile);
  if (target && !target.ids.has(fragment)) {
    internalErrors.push(`${rel(sourceFilePath)}: link to "${urlPath}#${fragment}" — target page has no id="${fragment}"`);
  }
}

async function checkHref(raw, filePath, page) {
  const href = raw.trim();
  if (!href || href.startsWith('javascript:') || href.startsWith('tel:')) return;

  if (href.startsWith('mailto:')) {
    if (!href.includes('@')) internalErrors.push(`${rel(filePath)}: malformed mailto link "${href}"`);
    return;
  }

  if (href.startsWith('#')) {
    const id = href.slice(1);
    if (id && !page.ids.has(id)) {
      internalErrors.push(`${rel(filePath)}: anchor "${href}" has no matching id="${id}" on the same page`);
    }
    return;
  }

  const hashIdx = href.indexOf('#');
  const pathPart = hashIdx === -1 ? href : href.slice(0, hashIdx);
  const fragment = hashIdx === -1 ? null : href.slice(hashIdx + 1);

  if (/^(https?:)?\/\//i.test(pathPart)) {
    const absolute = pathPart.startsWith('//') ? `https:${pathPart}` : pathPart;
    if (absolute.startsWith(SITE_URL)) {
      checkInternal(absolute.slice(SITE_URL.length) || '/', fragment, filePath);
    } else {
      await checkExternal(absolute, fragment, filePath);
    }
    return;
  }

  if (pathPart.startsWith('/')) {
    if (pathPart !== SITE_BASE && !pathPart.startsWith(`${SITE_BASE}/`)) {
      internalErrors.push(
        `${rel(filePath)}: root-relative link "${href}" is missing the "${SITE_BASE}" base prefix and will 404 when deployed`
      );
      return;
    }
    checkInternal(pathPart.slice(SITE_BASE.length) || '/', fragment, filePath);
    return;
  }

  internalErrors.push(`${rel(filePath)}: unsupported relative href "${href}" — use a "${SITE_BASE}"-prefixed absolute path`);
}

async function main() {
  for (const [filePath, page] of pages) {
    const skip = preconnectHrefs(page.html);
    for (const href of extractAll(HREF_RE, page.html)) {
      if (skip.has(href)) continue;
      await checkHref(href, filePath, page);
    }
  }

  console.log(`Checked ${pages.size} rendered page(s) in dist/.`);

  if (externalIssues.length) {
    console.log(`\n${externalIssues.length} external link warning(s):`);
    for (const msg of externalIssues) console.log(`  ⚠ ${msg}`);
  }

  if (internalErrors.length) {
    console.error(`\n${internalErrors.length} internal link error(s):`);
    for (const msg of internalErrors) console.error(`  ✗ ${msg}`);
  }

  const failed = internalErrors.length > 0 || (strictExternal && externalIssues.length > 0);
  if (!failed) console.log('\n✓ Link integrity check passed.');
  process.exit(failed ? 1 : 0);
}

main();
