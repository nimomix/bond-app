export interface LocaleHrefs {
  enHref: string;
  heHref: string;
}

/**
 * Resolves the redirect target for the root page based on a raw
 * `navigator.language`-style tag. Anything starting with "he" (he, he-IL, ...)
 * goes to the Hebrew page; everything else, including unset/unknown tags,
 * falls back to English.
 */
export function resolveLocaleHref(language: string | undefined | null, { enHref, heHref }: LocaleHrefs): string {
  const lang = (language || 'en').toLowerCase();
  return lang.startsWith('he') ? heHref : enHref;
}
