import { describe, expect, it } from 'vitest';
import { resolveLocaleHref } from './detectLocale';

const hrefs = { enHref: '/bond-app/en/', heHref: '/bond-app/he/' };

describe('resolveLocaleHref', () => {
  it('resolves English tags to the English href', () => {
    expect(resolveLocaleHref('en-US', hrefs)).toBe(hrefs.enHref);
  });

  it('resolves regional Hebrew tags to the Hebrew href', () => {
    expect(resolveLocaleHref('he-IL', hrefs)).toBe(hrefs.heHref);
  });

  it('resolves bare Hebrew tags to the Hebrew href', () => {
    expect(resolveLocaleHref('he', hrefs)).toBe(hrefs.heHref);
  });

  it('is case-insensitive', () => {
    expect(resolveLocaleHref('HE-il', hrefs)).toBe(hrefs.heHref);
  });

  it('falls back to English when the language is undefined', () => {
    expect(resolveLocaleHref(undefined, hrefs)).toBe(hrefs.enHref);
  });

  it('falls back to English when the language is empty', () => {
    expect(resolveLocaleHref('', hrefs)).toBe(hrefs.enHref);
  });

  it('falls back to English for unexpected/unsupported tags', () => {
    expect(resolveLocaleHref('fr-FR', hrefs)).toBe(hrefs.enHref);
  });
});
