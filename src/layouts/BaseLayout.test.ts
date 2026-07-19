import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { SITE_URL } from '../config/site';
import BaseLayout from './BaseLayout.astro';

async function render(locale: 'en' | 'he', pathname = '/') {
  const container = await AstroContainer.create();
  return container.renderToString(BaseLayout, {
    props: { locale, pathname },
    slots: { default: '<p>content</p>' },
  });
}

function attr(html: string, tagMatch: RegExp, attrName: string): string | undefined {
  const tag = html.match(tagMatch)?.[0];
  return tag?.match(new RegExp(`${attrName}="([^"]*)"`))?.[1];
}

describe('BaseLayout locale switching', () => {
  it('renders ltr/en attributes for the en locale', async () => {
    const html = await render('en');

    expect(attr(html, /<html[^>]*>/, 'lang')).toBe('en');
    expect(attr(html, /<html[^>]*>/, 'dir')).toBe('ltr');
  });

  it('renders rtl/he attributes for the he locale', async () => {
    const html = await render('he');

    expect(attr(html, /<html[^>]*>/, 'lang')).toBe('he');
    expect(attr(html, /<html[^>]*>/, 'dir')).toBe('rtl');
  });

  it('points canonical and hreflang links at the right locale for en', async () => {
    const html = await render('en', '/privacy/');

    expect(attr(html, /<link rel="canonical"[^>]*>/, 'href')).toBe(
      `${SITE_URL}/en/privacy/`
    );
    expect(attr(html, /<link rel="alternate" hreflang="en"[^>]*>/, 'href')).toBe(
      `${SITE_URL}/en/privacy/`
    );
    expect(attr(html, /<link rel="alternate" hreflang="he"[^>]*>/, 'href')).toBe(
      `${SITE_URL}/he/privacy/`
    );
    expect(attr(html, /<link rel="alternate" hreflang="x-default"[^>]*>/, 'href')).toBe(
      `${SITE_URL}/en/privacy/`
    );
  });

  it('points canonical and hreflang links at the right locale for he', async () => {
    const html = await render('he', '/privacy/');

    expect(attr(html, /<link rel="canonical"[^>]*>/, 'href')).toBe(
      `${SITE_URL}/he/privacy/`
    );
    expect(attr(html, /<link rel="alternate" hreflang="en"[^>]*>/, 'href')).toBe(
      `${SITE_URL}/en/privacy/`
    );
    expect(attr(html, /<link rel="alternate" hreflang="he"[^>]*>/, 'href')).toBe(
      `${SITE_URL}/he/privacy/`
    );
    expect(attr(html, /<link rel="alternate" hreflang="x-default"[^>]*>/, 'href')).toBe(
      `${SITE_URL}/en/privacy/`
    );
  });

  it('sets the og:locale meta tag per locale', async () => {
    const en = await render('en');
    const he = await render('he');

    expect(attr(en, /<meta property="og:locale"[^>]*>/, 'content')).toBe('en_US');
    expect(attr(he, /<meta property="og:locale"[^>]*>/, 'content')).toBe('he_IL');
  });
});
