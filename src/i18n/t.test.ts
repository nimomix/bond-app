import { describe, expect, test } from 'vitest';
import en from './en.json';
import he from './he.json';
import { getStrings } from './t';
import type { Locale } from '../config/site';

type Leaf = { path: string; type: string };

function collectLeaves(value: unknown, prefix = ''): Leaf[] {
  if (Array.isArray(value) || value === null || typeof value !== 'object') {
    return [{ path: prefix, type: Array.isArray(value) ? 'array' : typeof value }];
  }
  return Object.entries(value).flatMap(([key, child]) =>
    collectLeaves(child, prefix ? `${prefix}.${key}` : key)
  );
}

describe('i18n key parity', () => {
  const enLeaves = collectLeaves(en);
  const heLeaves = collectLeaves(he);
  const enPaths = new Set(enLeaves.map((leaf) => leaf.path));
  const hePaths = new Set(heLeaves.map((leaf) => leaf.path));

  test('every key in en.json exists in he.json', () => {
    const missingFromHe = [...enPaths].filter((path) => !hePaths.has(path));
    expect(missingFromHe).toEqual([]);
  });

  test('every key in he.json exists in en.json', () => {
    const missingFromEn = [...hePaths].filter((path) => !enPaths.has(path));
    expect(missingFromEn).toEqual([]);
  });

  test('shared keys have matching value types (string vs array vs object)', () => {
    const enTypeByPath = new Map(enLeaves.map((leaf) => [leaf.path, leaf.type]));
    const heTypeByPath = new Map(heLeaves.map((leaf) => [leaf.path, leaf.type]));
    const mismatched = [...enTypeByPath.entries()]
      .filter(([path]) => heTypeByPath.has(path))
      .filter(([path, type]) => heTypeByPath.get(path) !== type)
      .map(([path, type]) => `${path}: en=${type} he=${heTypeByPath.get(path)}`);
    expect(mismatched).toEqual([]);
  });
});

describe('getStrings', () => {
  test('returns the dictionary for a known locale', () => {
    expect(getStrings('he')).toBe(he);
  });

  test('falls back to en for an unknown locale', () => {
    const unknownLocale = 'fr' as Locale;
    expect(getStrings(unknownLocale)).toBe(en);
  });
});
