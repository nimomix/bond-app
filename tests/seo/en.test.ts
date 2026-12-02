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

describe('SEO head tags — pages built with BaseLayout/LegalLayout', () => {
  it.each([
    ['en home (BaseLayout)', 'en/index.html'],
    ['en privacy (LegalLayout)', 'en/privacy/index.html'],
    ['en terms (LegalLayout)', 'en/terms/index.html'],
  ])('%s carries title/description/canonical/OG tags and lang="en"', (_label, relativePath) => {
    const head = loadHead(relativePath);

    expectBaseTags(head, 'en');
    expectLayoutSeoTags(head);
  });
});

describe('SEO head tags — pages without a shared layout', () => {
  it('root redirect page (index.html) has the tags it actually emits, no description or OG tags', () => {
    const head = loadHead('index.html');

    expectBaseTags(head, 'en');
    expectNonEmpty(head.linkByRel('canonical'));

    // Not rendered through BaseLayout — no description or OG tags to assert.
    expect(head.metaByName('description')).toBeNull();
    expect(head.metaByProperty('og:title')).toBeNull();
  });

  it('404 page has the tags it actually emits, no description, canonical, or OG tags', () => {
    const head = loadHead('404.html');

    expectBaseTags(head, 'en');

    // Not rendered through BaseLayout — no description, canonical, or OG tags to assert.
    expect(head.metaByName('description')).toBeNull();
    expect(head.linkByRel('canonical')).toBeNull();
    expect(head.metaByProperty('og:title')).toBeNull();
  });
});
