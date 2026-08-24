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

/**
 * Known count of untranslated `TBD` leaves in he.json.
 *
 * The no-TBD rule is only enforceable on en.json today: he.json is deliberately
 * untranslated while ENABLE_HEBREW_SWITCHER is off, so asserting it on HE would
 * fail every CI run. Pinning the backlog keeps the gap enforced in the one
 * direction that matters — it may only ever go DOWN. When it reaches 0 the gated
 * assertion below can be un-gated and this constant deleted.
 */
const HE_TBD_BACKLOG = 55;

describe('placeholder content', () => {
  const hasTbd = ([, value]: [string, string]) => value.toUpperCase().includes('TBD');
  const heTbdKeys = Object.entries(flatHe).filter(hasTbd).map(([key]) => key);

  it('en.json contains no TBD placeholders', () => {
    expect(Object.entries(flatEn).filter(hasTbd).map(([key]) => key)).toEqual([]);
  });

  // Arms itself the moment the switcher ships, so Hebrew can never go live with
  // TBD strings in it. Until then the backlog test below keeps the gap visible.
  it.skipIf(!ENABLE_HEBREW_SWITCHER)(
    'he.json contains no TBD placeholders (gated on ENABLE_HEBREW_SWITCHER)',
    () => {
      expect(heTbdKeys).toEqual([]);
    },
  );

  it('he.json TBD backlog has not grown', () => {
    if (heTbdKeys.length > 0) {
      // Printed on every CI run: the skipped assertion above must not be invisible.
      console.warn(
        `[i18n] he.json still has ${heTbdKeys.length}/${Object.keys(flatHe).length} ` +
          'untranslated TBD leaves; the he.json no-TBD assertion is skipped until ' +
          'ENABLE_HEBREW_SWITCHER is on.',
      );
    }
    expect(
      heTbdKeys.length,
      'he.json TBD count changed — update HE_TBD_BACKLOG (and drop it entirely at 0)',
    ).toBe(HE_TBD_BACKLOG);
  });

  it('every he.json TBD placeholder has a real en.json string behind it', () => {
    for (const key of heTbdKeys) {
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
    expect(getStrings('fr' as unknown as Locale)).toBe(en);
    expect(getStrings(undefined as unknown as Locale)).toBe(en);
  });
});
