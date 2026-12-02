import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import { SITE_BASE, SITE_URL } from './config/site';

import RootRedirect from './pages/index.astro';
import NotFound from './pages/404.astro';
import EnHome from './pages/en/index.astro';
import EnPrivacy from './pages/en/privacy.astro';
import EnTerms from './pages/en/terms.astro';
import HeHome from './pages/he/index.astro';
import HePrivacy from './pages/he/privacy.astro';
import HeTerms from './pages/he/terms.astro';

// Every route this site actually builds. Kept in sync by hand with src/pages/**
// (this repo is small and static enough that a glob would be more indirection
// than it's worth); the test below fails loudly if it drifts.
const PAGES = [
  { route: '/', Component: RootRedirect },
  { route: '/en/', Component: EnHome },
  { route: '/en/privacy/', Component: EnPrivacy },
  { route: '/en/terms/', Component: EnTerms },
  { route: '/he/', Component: HeHome },
  { route: '/he/privacy/', Component: HePrivacy },
  { route: '/he/terms/', Component: HeTerms },
  { route: '/404.html', Component: NotFound },
];

const publicDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');

const HREF_ATTR_RE = /<(?:a|link)\b[^>]*?\s(?:href)=["']([^"']+)["'][^>]*>/gi;
const ID_ATTR_RE = /\bid=["']([^"']+)["']/gi;

interface RenderedPage {
  route: string;
  html: string;
  ids: Set<string>;
}

type Classified =
  | { kind: 'skip' }
  | { kind: 'fragment'; fragment: string }
  | { kind: 'internal'; routePath: string; fragment?: string }
  | { kind: 'bare-root'; href: string }
  | { kind: 'relative'; href: string };

function classifyHref(href: string): Classified {
  if (/^(mailto:|tel:|javascript:)/i.test(href)) return { kind: 'skip' };
  if (href.startsWith('#')) return { kind: 'fragment', fragment: href.slice(1) };
  if (/^https?:\/\//i.test(href)) {
    if (href === SITE_URL || href.startsWith(`${SITE_URL}/`)) {
      const rest = href.slice(SITE_URL.length) || '/';
      const [routePath, fragment] = rest.split('#');
      return { kind: 'internal', routePath, fragment };
    }
    return { kind: 'skip' }; // external domain, or same domain but outside SITE_URL
  }
  if (href.startsWith('//')) return { kind: 'skip' }; // protocol-relative external
  if (href.startsWith('/')) {
    if (href === SITE_BASE || href.startsWith(`${SITE_BASE}/`)) {
      const rest = href.slice(SITE_BASE.length) || '/';
      const [routePath, fragment] = rest.split('#');
      return { kind: 'internal', routePath, fragment };
    }
    return { kind: 'bare-root', href }; // absolute path missing SITE_BASE — would 404 under `base`
  }
  return { kind: 'relative', href };
}

function normalizeRoute(routePath: string): string {
  if (routePath === '') return '/';
  if (path.extname(routePath)) return routePath; // asset, e.g. /brand/favicon-32.png
  return routePath.endsWith('/') ? routePath : `${routePath}/`;
}

describe('internal link integrity (both locales)', () => {
  const rendered = new Map<string, RenderedPage>();

  beforeAll(async () => {
    const container = await AstroContainer.create();
    for (const { route, Component } of PAGES) {
      const html = await container.renderToString(Component as never);
      const ids = new Set<string>();
      for (const m of html.matchAll(ID_ATTR_RE)) ids.add(m[1]);
      rendered.set(route, { route, html, ids });
    }
  });

  it('renders every page', () => {
    expect(rendered.size).toBe(PAGES.length);
  });

  it('has no dead internal <a>/<link> hrefs across en and he', () => {
    const errors: string[] = [];
    let checked = 0;

    for (const page of rendered.values()) {
      for (const m of page.html.matchAll(HREF_ATTR_RE)) {
        const href = m[1];
        const info = classifyHref(href);
        if (info.kind === 'skip') continue;
        checked++;

        if (info.kind === 'bare-root') {
          errors.push(`${page.route}: "${info.href}" is missing the "${SITE_BASE}" base prefix`);
          continue;
        }
        if (info.kind === 'relative') {
          errors.push(`${page.route}: relative href "${info.href}" is not supported (internal links must be base-prefixed)`);
          continue;
        }
        if (info.kind === 'fragment') {
          if (!page.ids.has(info.fragment)) {
            errors.push(`${page.route}: "#${info.fragment}" has no matching id on the page`);
          }
          continue;
        }

        // info.kind === 'internal'
        const route = normalizeRoute(info.routePath);
        if (path.extname(route)) {
          if (!existsSync(path.join(publicDir, route))) {
            errors.push(`${page.route}: "${href}" -> no static asset at public${route}`);
          }
          continue;
        }
        const target = rendered.get(route);
        if (!target) {
          errors.push(`${page.route}: "${href}" -> route "${route}" does not exist`);
          continue;
        }
        if (info.fragment && !target.ids.has(info.fragment)) {
          errors.push(`${page.route}: "${href}" -> #${info.fragment} has no matching id on ${route}`);
        }
      }
    }

    expect(errors, errors.join('\n')).toEqual([]);
    expect(checked).toBeGreaterThan(0);
  });
});
