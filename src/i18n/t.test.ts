import { describe, expect, it } from 'vitest';
import en from './en.json';
import he from './he.json';
import { getStrings } from './t';
import { LOCALES } from '../config/site';

type Tree = { [key: string]: Tree | unknown };

function collectKeyPaths(node: unknown, prefix = ''): string[] {
  if (Array.isArray(node) || node === null || typeof node !== 'object') {
    return [prefix];
  }
  return Object.entries(node as Tree).flatMap(([key, value]) =>
    collectKeyPaths(value, prefix ? `${prefix}.${key}` : key)
  );
}

function collectStringLeafPaths(node: unknown, prefix = ''): string[] {
  if (typeof node === 'string') {
    return [prefix];
  }
  if (Array.isArray(node)) {
    return node.flatMap((item, index) => collectStringLeafPaths(item, `${prefix}[${index}]`));
  }
  if (node !== null && typeof node === 'object') {
    return Object.entries(node as Tree).flatMap(([key, value]) =>
      collectStringLeafPaths(value, prefix ? `${prefix}.${key}` : key)
    );
  }
  return [];
}

describe('i18n key parity', () => {
  const enPaths = collectKeyPaths(en);
  const hePaths = collectKeyPaths(he);
  const hePathSet = new Set(hePaths);
  const enPathSet = new Set(enPaths);

  it('every en.json key path exists in he.json', () => {
    const missing = enPaths.filter((path) => !hePathSet.has(path));
    expect(missing, `he.json is missing key paths:\n${missing.join('\n')}`).toEqual([]);
  });

  it('every he.json key path exists in en.json', () => {
    const missing = hePaths.filter((path) => !enPathSet.has(path));
    expect(missing, `en.json is missing key paths:\n${missing.join('\n')}`).toEqual([]);
  });
});

describe('getStrings()', () => {
  const enLeafPaths = collectStringLeafPaths(en).sort();

  it.each(LOCALES)('%s returns the full Strings shape', (locale) => {
    const strings = getStrings(locale);
    const leafPaths = collectStringLeafPaths(strings).sort();
    expect(leafPaths).toEqual(enLeafPaths);

    for (const path of leafPaths) {
      const value = path
        .replace(/\[(\d+)\]/g, '.$1')
        .split('.')
        .reduce((acc: unknown, key) => (acc as Tree)[key], strings as unknown);
      expect(typeof value, `${locale}: ${path} should be a string`).toBe('string');
    }
  });
});
