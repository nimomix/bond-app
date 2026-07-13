import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));
const en = JSON.parse(readFileSync(path.join(dir, 'en.json'), 'utf-8'));
const he = JSON.parse(readFileSync(path.join(dir, 'he.json'), 'utf-8'));

function collectPaths(value, prefix, paths) {
  if (prefix) paths.add(prefix);

  if (Array.isArray(value)) {
    paths.add(`${prefix}[]=${value.length}`);
    value.forEach((item, index) => collectPaths(item, `${prefix}[${index}]`, paths));
  } else if (value !== null && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      collectPaths(value[key], prefix ? `${prefix}.${key}` : key, paths);
    }
  }
  return paths;
}

test('en.json and he.json expose the same nested key structure', () => {
  const enPaths = collectPaths(en, '', new Set());
  const hePaths = collectPaths(he, '', new Set());

  const missingInHe = [...enPaths].filter((p) => !hePaths.has(p)).sort();
  const missingInEn = [...hePaths].filter((p) => !enPaths.has(p)).sort();

  assert.deepEqual(missingInHe, [], `he.json is missing keys present in en.json:\n${missingInHe.join('\n')}`);
  assert.deepEqual(missingInEn, [], `en.json is missing keys present in he.json:\n${missingInEn.join('\n')}`);
});
