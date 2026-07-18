import { describe, expect, it } from 'vitest';
import { getStrings } from './t';
import en from './en.json';
import he from './he.json';
import type { Locale } from '../config/site';

function collectKeys(value: unknown, prefix = ''): string[] {
  if (value === null || typeof value !== 'object') {
    return [prefix];
  }
  if (Array.isArray(value)) {
    return value.flatMap((child, index) => collectKeys(child, `${prefix}[${index}]`));
  }
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    collectKeys(child, prefix ? `${prefix}.${key}` : key)
  );
}

describe('getStrings', () => {
  it('returns the matching dictionary for a known locale', () => {
    expect(getStrings('en')).toBe(en);
    expect(getStrings('he')).toBe(he);
  });

  it('falls back to en for an unknown locale', () => {
    const unknown = 'fr' as unknown as Locale;
    expect(getStrings(unknown)).toBe(en);
  });
});

describe('en/he key parity', () => {
  it('has no keys in en.json missing from he.json', () => {
    const enKeys = collectKeys(en);
    const heKeys = new Set(collectKeys(he));
    const missing = enKeys.filter((key) => !heKeys.has(key));
    expect(missing).toEqual([]);
  });

  it('has no keys in he.json missing from en.json', () => {
    const heKeys = collectKeys(he);
    const enKeys = new Set(collectKeys(en));
    const missing = heKeys.filter((key) => !enKeys.has(key));
    expect(missing).toEqual([]);
  });
});
