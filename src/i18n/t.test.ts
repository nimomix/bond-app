import { describe, expect, it } from 'vitest';
import { getStrings } from './t';
import en from './en.json';
import he from './he.json';
import type { Locale } from '../config/site';

describe('getStrings', () => {
  it('returns the English dictionary for "en"', () => {
    expect(getStrings('en')).toEqual(en);
  });

  it('returns the Hebrew dictionary for "he"', () => {
    expect(getStrings('he')).toEqual(he);
  });

  it('falls back to the English dictionary for an invalid locale', () => {
    expect(getStrings('fr' as unknown as Locale)).toEqual(en);
  });

  it('falls back to the English dictionary for an undefined locale', () => {
    expect(getStrings(undefined as unknown as Locale)).toEqual(en);
  });
});
