import { describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import DownloadButtons from '../src/components/DownloadButtons.astro';
import { LOCALES } from '../src/config/site';

function extractTags(html: string, tagName: string): string[] {
  return [...html.matchAll(new RegExp(`<${tagName}\\b[^>]*>`, 'g'))].map((m) => m[0]);
}

describe('DownloadButtons', () => {
  it.each(LOCALES)('locale=%s renders both store controls as inert <button> elements, not links', async (locale) => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(DownloadButtons, {
      props: { locale },
    });

    // There must be no <a> pretending to be a download control — that would
    // be a dead/placeholder link instead of an inert disabled button.
    expect(extractTags(html, 'a')).toHaveLength(0);

    const buttons = extractTags(html, 'button');
    expect(buttons).toHaveLength(2);

    for (const button of buttons) {
      expect(button).toContain('type="button"');
      expect(button).toContain('aria-disabled="true"');
      expect(button).not.toMatch(/\bhref=/);
    }
  });

  it('keeps aria-disabled="true" regardless of the align prop', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(DownloadButtons, {
      props: { locale: 'en', align: 'center' },
    });

    const buttons = extractTags(html, 'button');
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      expect(button).toContain('aria-disabled="true"');
    }
  });
});
