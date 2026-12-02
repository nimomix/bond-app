import { describe, expect, it } from 'vitest';
import { loadHead, type PageHead } from '../helpers/head';

function expectNonEmpty(value: string | null | undefined) {
  expect(value).toBeTruthy();
  expect(value!.trim().length).toBeGreaterThan(0);
}

function expectBaseTags(head: PageHead, lang: string) {
  expect(head.document.documentElement.getAttribute('lang')).toBe(lang);
  expect(head.document.querySelector('head > meta[charset]')).not.toBeNull();
  expectNonEmpty(head.metaByName('viewport'));
  expectNonEmpty(head.title);
}

function expectLayoutSeoTags(head: PageHead) {
  expectNonEmpty(head.metaByName('description'));
  expectNonEmpty(head.linkByRel('canonical'));
  expectNonEmpty(head.metaByProperty('og:title'));
  expectNonEmpty(head.metaByProperty('og:description'));
  expectNonEmpty(head.metaByProperty('og:image'));
}

/** BaseLayout.astro:36-38 emits hreflang alternates for en/he/x-default on every page. */
function expectHreflangAlternates(head: PageHead) {
  const en = head.document.querySelector('head > link[rel="alternate"][hreflang="en"]');
  const he = head.document.querySelector('head > link[rel="alternate"][hreflang="he"]');
  const xDefault = head.document.querySelector('head > link[rel="alternate"][hreflang="x-default"]');

  expectNonEmpty(en?.getAttribute('href'));
  expectNonEmpty(he?.getAttribute('href'));
  expectNonEmpty(xDefault?.getAttribute('href'));
}

describe('SEO head tags — he pages built with BaseLayout/LegalLayout', () => {
  it.each([
    ['he home (BaseLayout)', 'he/index.html'],
    ['he privacy (LegalLayout)', 'he/privacy/index.html'],
    ['he terms (LegalLayout)', 'he/terms/index.html'],
  ])('%s carries title/description/canonical/OG tags, lang="he", dir="rtl", and hreflang alternates', (_label, relativePath) => {
    const head = loadHead(relativePath);

    expectBaseTags(head, 'he');
    expectLayoutSeoTags(head);
    expectHreflangAlternates(head);

    // BaseLayout.astro:19,26 sets dir="rtl" for the he locale.
    expect(head.document.documentElement.getAttribute('dir')).toBe('rtl');
  });
});
