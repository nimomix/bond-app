import { describe, expect, it } from 'vitest';
import { getStrings } from './t';
import type { Locale } from '../config/site';
import en from './en.json';
import he from './he.json';

describe('getStrings', () => {
  it('returns the English dictionary for "en"', () => {
    expect(getStrings('en')).toEqual(en);
  });

  it('returns the Hebrew dictionary for "he"', () => {
    expect(getStrings('he')).toEqual(he);
  });

  it('falls back to English for an invalid locale', () => {
    expect(getStrings('fr' as Locale)).toEqual(en);
  });

  it('falls back to English for an undefined locale', () => {
    expect(getStrings(undefined as unknown as Locale)).toEqual(en);
  });
});
