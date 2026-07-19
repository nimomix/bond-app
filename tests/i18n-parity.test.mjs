import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const i18nDir = path.join(__dirname, '..', 'src', 'i18n');

function loadJson(locale) {
  return JSON.parse(readFileSync(path.join(i18nDir, `${locale}.json`), 'utf-8'));
}

function flattenKeys(value, prefix = '') {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => flattenKeys(item, `${prefix}[${index}]`));
  }
  if (value !== null && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) =>
      flattenKeys(child, prefix ? `${prefix}.${key}` : key)
    );
  }
  return [prefix];
}

test('en.json and he.json have identical key sets', () => {
  const en = new Set(flattenKeys(loadJson('en')));
  const he = new Set(flattenKeys(loadJson('he')));

  const missingInHe = [...en].filter((key) => !he.has(key)).sort();
  const missingInEn = [...he].filter((key) => !en.has(key)).sort();

  assert.deepEqual(missingInHe, [], `Keys present in en.json but missing from he.json: ${missingInHe.join(', ')}`);
  assert.deepEqual(missingInEn, [], `Keys present in he.json but missing from en.json: ${missingInEn.join(', ')}`);
});
