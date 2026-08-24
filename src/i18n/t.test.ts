import { describe, it, expect } from 'vitest';
import en from './en.json';
import he from './he.json';
import { getStrings } from './t';
import { ENABLE_HEBREW_SWITCHER, LOCALES, type Locale } from '../config/site';

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/**
 * Flattens a dictionary to `path -> leaf value`. Array entries get their index in
 * the path (`pillars.items.0.title`), so an identical key set between two
 * dictionaries also proves every array has the same length.
 */
function flatten(value: Json, prefix = ''): Record<string, string> {
  if (Array.isArray(value)) {
    return Object.assign({}, ...value.map((item, i) => flatten(item, `${prefix}${i}.`)));
  }
  if (value !== null && typeof value === 'object') {
    return Object.assign(
      {},
      ...Object.entries(value).map(([key, item]) => flatten(item, `${prefix}${key}.`)),
    );
  }
  return { [prefix.slice(0, -1)]: String(value) };
}

const flatEn = flatten(en as Json);
const flatHe = flatten(he as Json);

/** Array paths that the marketing page renders positionally — a length drift breaks layout. */
const ARRAY_PATHS: Array<[path: string, length: number]> = [
  ['whatIsABond.body', 2],
  ['whatIsABond.exampleBond.statusSteps', 4],
  ['pillars.items', 3],
  ['refrain.steps', 4],
];

function arrayAt(dict: unknown, path: string): unknown[] {
  const value = path
    .split('.')
    .reduce<unknown>((node, key) => (node as Record<string, unknown>)?.[key], dict);
  expect(Array.isArray(value), `${path} should be an array`).toBe(true);
  return value as unknown[];
}

describe('dictionary parity', () => {
  it('en.json and he.json have identical key sets', () => {
    const enKeys = Object.keys(flatEn).sort();
    const heKeys = Object.keys(flatHe).sort();

    expect(heKeys.filter((key) => !(key in flatEn))).toEqual([]);
    expect(enKeys.filter((key) => !(key in flatHe))).toEqual([]);
    expect(heKeys).toEqual(enKeys);
  });

  it.each(ARRAY_PATHS)('%s has %i entries in both dictionaries', (path, length) => {
    expect(arrayAt(en, path)).toHaveLength(length);
    expect(arrayAt(he, path)).toHaveLength(length);
  });
});

describe('placeholder content', () => {
  const hasTbd = ([, value]: [string, string]) => value.toUpperCase().includes('TBD');

  it('en.json contains no TBD placeholders', () => {
    expect(Object.entries(flatEn).filter(hasTbd).map(([key]) => key)).toEqual([]);
  });

  // he.json is deliberately unfinished while ENABLE_HEBREW_SWITCHER is off (see
  // src/config/site.ts). This assertion arms itself the moment the switcher ships,
  // so Hebrew can never go live with TBD strings in it.
  it.runIf(ENABLE_HEBREW_SWITCHER)('he.json contains no TBD placeholders', () => {
    expect(Object.entries(flatHe).filter(hasTbd).map(([key]) => key)).toEqual([]);
  });

  it('every he.json TBD placeholder has a real en.json string behind it', () => {
    for (const [key] of Object.entries(flatHe).filter(hasTbd)) {
      expect(flatEn[key], `missing EN source for untranslated key ${key}`).toBeTruthy();
    }
  });
});

describe('getStrings', () => {
  it('returns the English dictionary for "en"', () => {
    expect(getStrings('en')).toBe(en);
  });

  it('returns the Hebrew dictionary for "he"', () => {
    expect(getStrings('he')).toBe(he);
  });

  it('resolves every configured locale', () => {
    for (const locale of LOCALES) {
      expect(getStrings(locale)).toBeDefined();
    }
  });

  it('falls back to English for an unknown locale', () => {
    expect(getStrings('fr' as Locale)).toBe(en);
    expect(getStrings(undefined as unknown as Locale)).toBe(en);
  });
});
