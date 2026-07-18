import { describe, expect, it } from 'vitest';
import en from './en.json';
import he from './he.json';

describe('i18n dictionaries', () => {
  it('parses en.json as an object', () => {
    expect(typeof en).toBe('object');
    expect(en).not.toBeNull();
  });

  it('parses he.json as an object', () => {
    expect(typeof he).toBe('object');
    expect(he).not.toBeNull();
  });
});
