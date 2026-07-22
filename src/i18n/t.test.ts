import { describe, expect, test } from 'vitest';
import en from './en.json';
import he from './he.json';
import { getStrings } from './t';
import type { Locale } from '../config/site';

type Leaf = { path: string; type: string };

// Recurses into arrays (indexing each element as `path[i]`) as well as objects, so
// keys nested inside arrays of objects (e.g. pillars.items[0].title) are covered.
// Array nodes are recorded themselves (type 'array') in addition to their elements,
// so type-mismatch and length checks below can still see the array boundary.
function collectLeaves(value: unknown, prefix = ''): Leaf[] {
  if (Array.isArray(value)) {
    return [
      { path: prefix, type: 'array' },
      ...value.flatMap((item, index) => collectLeaves(item, `${prefix}[${index}]`)),
    ];
  }
  if (value !== null && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) =>
      collectLeaves(child, prefix ? `${prefix}.${key}` : key)
    );
  }
  return [{ path: prefix, type: value === null ? 'null' : typeof value }];
}

function collectArrayLengths(value: unknown, prefix = ''): Map<string, number> {
  const lengths = new Map<string, number>();
  if (Array.isArray(value)) {
    lengths.set(prefix, value.length);
    value.forEach((item, index) => {
      collectArrayLengths(item, `${prefix}[${index}]`).forEach((len, path) => lengths.set(path, len));
    });
  } else if (value !== null && typeof value === 'object') {
    Object.entries(value).forEach(([key, child]) => {
      collectArrayLengths(child, prefix ? `${prefix}.${key}` : key).forEach((len, path) =>
        lengths.set(path, len)
      );
    });
  }
  return lengths;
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

  test('shared array paths have matching lengths', () => {
    const enLengths = collectArrayLengths(en);
    const heLengths = collectArrayLengths(he);
    const mismatched = [...enLengths.entries()]
      .filter(([path]) => heLengths.has(path))
      .filter(([path, length]) => heLengths.get(path) !== length)
      .map(([path, length]) => `${path}: en=${length} he=${heLengths.get(path)}`);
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
