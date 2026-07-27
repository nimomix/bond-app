import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Footer from '../src/components/Footer.astro';
import Nav from '../src/components/Nav.astro';
import { LOCALES, SITE_BASE } from '../src/config/site';

const distDir = fileURLToPath(new URL('../dist/', import.meta.url));

function extractAnchorTags(html: string): string[] {
  return [...html.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]);
}

function hrefOf(anchorTag: string): string | undefined {
  return anchorTag.match(/href="([^"]*)"/)?.[1];
}

// Hrefs are emitted as `${SITE_BASE}/{locale}/{page}/`; the corresponding
// built output on disk lives at dist/{locale}/{page}/index.html (the base
// path prefix is only added for serving under a subpath, not to the file tree).
function builtPageFor(href: string): string {
  const relative = href.startsWith(SITE_BASE) ? href.slice(SITE_BASE.length) : href;
  return path.join(distDir, relative, 'index.html');
}

beforeAll(() => {
  if (!existsSync(distDir)) {
    throw new Error(`dist/ not found at ${distDir} — run "npm run build" before the test suite.`);
  }
});

describe('Footer legal links resolve to real built pages', () => {
  it.each(LOCALES)('locale=%s', async (locale) => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Footer, {
      props: { locale, pathname: '/' },
    });

    const anchors = extractAnchorTags(html);
    const privacyHref = anchors.map(hrefOf).find((href) => href?.includes('/privacy/'));
    const termsHref = anchors.map(hrefOf).find((href) => href?.includes('/terms/'));

    expect(privacyHref, 'Footer must render a privacy link').toBeDefined();
    expect(termsHref, 'Footer must render a terms link').toBeDefined();

    for (const href of [privacyHref!, termsHref!]) {
      const builtPage = builtPageFor(href);
      expect(existsSync(builtPage), `expected built page for href="${href}" at ${builtPage}`).toBe(true);
    }
  });
});

describe('Nav', () => {
  // Nav currently exposes only the home wordmark link and a "coming soon"
  // in-page CTA — privacy/terms links live in Footer, not Nav. If Nav ever
  // grows its own privacy/terms links, extend this suite with the same
  // built-page resolution check used for Footer above.
  it.each(LOCALES)('locale=%s does not render privacy/terms links today', async (locale) => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Nav, {
      props: { locale, pathname: '/' },
    });

    const hrefs = extractAnchorTags(html).map(hrefOf);
    expect(hrefs.some((href) => href?.includes('/privacy/'))).toBe(false);
    expect(hrefs.some((href) => href?.includes('/terms/'))).toBe(false);
  });

  it.each(LOCALES)('locale=%s home link resolves to a real built page', async (locale) => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Nav, {
      props: { locale, pathname: '/' },
    });

    const wordmark = extractAnchorTags(html).find((tag) => tag.includes('class="wordmark"'));
    expect(wordmark, 'Nav must render the wordmark home link').toBeDefined();

    const href = hrefOf(wordmark!);
    expect(href).toBeDefined();
    expect(existsSync(builtPageFor(href!)), `expected built page for href="${href}"`).toBe(true);
  });
});
