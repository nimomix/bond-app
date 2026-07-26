import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const en = JSON.parse(readFileSync(new URL('en.json', import.meta.url)));
const he = JSON.parse(readFileSync(new URL('he.json', import.meta.url)));

// Flattens an object/array into a sorted list of dot/bracket-notation key
// paths, e.g. { a: { b: 1 }, c: [1, 2] } -> ['a', 'a.b', 'c', 'c[0]', 'c[1]'].
function collectKeyPaths(value, prefix, out) {
  if (Array.isArray(value)) {
    value.forEach((item, i) => {
      const path = `${prefix}[${i}]`;
      out.push(path);
      collectKeyPaths(item, path, out);
    });
    return out;
  }
  if (value !== null && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      const path = prefix ? `${prefix}.${key}` : key;
      out.push(path);
      collectKeyPaths(value[key], path, out);
    }
    return out;
  }
  return out;
}

test('en.json and he.json expose the same set of translation keys', () => {
  const enKeys = new Set(collectKeyPaths(en, '', []));
  const heKeys = new Set(collectKeyPaths(he, '', []));

  const missingInHe = [...enKeys].filter((k) => !heKeys.has(k)).sort();
  const missingInEn = [...heKeys].filter((k) => !enKeys.has(k)).sort();

  assert.deepEqual(
    { missingInHe, missingInEn },
    { missingInHe: [], missingInEn: [] },
    'Locale key sets diverged between src/i18n/en.json and src/i18n/he.json'
  );
});
