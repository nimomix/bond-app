import { describe, expect, it } from 'vitest';
import { getStrings } from './t';
import en from './en.json';
import he from './he.json';
import type { Locale } from '../config/site';

function collectKeyPaths(value: unknown, prefix = ''): string[] {
  if (Array.isArray(value)) {
    return [prefix];
  }
  if (value !== null && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
      collectKeyPaths(child, prefix ? `${prefix}.${key}` : key),
    );
  }
  return [prefix];
}

describe('getStrings', () => {
  it('returns the dictionary for a known locale', () => {
    expect(getStrings('en')).toBe(en);
    expect(getStrings('he')).toBe(he);
  });

  it('falls back to en for an unknown locale', () => {
    expect(getStrings('fr' as Locale)).toBe(en);
    expect(getStrings(undefined as unknown as Locale)).toBe(en);
  });
});

describe('en/he key parity', () => {
  it('has the exact same set of keys in en.json and he.json', () => {
    const enKeys = new Set(collectKeyPaths(en));
    const heKeys = new Set(collectKeyPaths(he));

    const missingFromHe = [...enKeys].filter((key) => !heKeys.has(key));
    const missingFromEn = [...heKeys].filter((key) => !enKeys.has(key));

    expect(missingFromHe, `keys present in en.json but missing from he.json`).toEqual([]);
    expect(missingFromEn, `keys present in he.json but missing from en.json`).toEqual([]);
  });
});
