import { describe, expect, it } from 'vitest';
import { ALPHABET, ENGLISH_ALPHABET, POLISH_ALPHABET, foldLetter, normalizeText, generateMapping, generateKeyedMapping, generateDailyMapping, keywordAlphabet, isValidMapping, encrypt, decrypt, invertMapping, isCorrectSolution, dailySeed } from '../../src/engine';
import type { KeyedMethod } from '../../src/engine';
import { createDailyPuzzle, selectQuotation, KEYWORDS } from '../../src/puzzles/daily';
import * as old from '../fixtures/english-v112-cipher';
import * as baseline from '../fixtures/english-v112-daily';

const pl = POLISH_ALPHABET;
const pool = ['ŻÓŁĆ', 'SZYFR', 'ZAGADKA', 'ŁAMIGŁÓWKA', 'MYŚL'];
const methods: KeyedMethod[] = ['K1', 'K2', 'K3', 'K4'];

describe('English v1.1.2 compatibility', () => {
  it('preserves randomized mappings and explicit English defaults', () => {
    for (let i = 0; i < 1000; i++) {
      const seed = 'compat-' + i;
      const expected = old.generateMapping(seed);
      expect(generateMapping(seed)).toEqual(expected);
      expect(generateMapping(seed, ENGLISH_ALPHABET)).toEqual(expected);
    }
  });
  it('matches the pinned daily implementation for all annual slots and wrap dates', () => {
    for (let offset = -1; offset <= 366; offset++) {
      const date = new Date(Date.UTC(2027, 0, 1 + offset)).toISOString().slice(0, 10);
      const expected = baseline.createDailyPuzzle(date);
      const actual = createDailyPuzzle(date);
      expect(actual.puzzle).toEqual(expected.puzzle);
      expect(actual.reveal()).toEqual(expected.reveal());
      for (const level of ['easy', 'medium', 'hard'] as const) {
        expect(actual.assistance(level)).toEqual(expected.assistance(level));
      }
      const seed = dailySeed(date, selectQuotation(date).id);
      expect(generateDailyMapping(seed, KEYWORDS)).toEqual(old.generateDailyMapping(seed, baseline.KEYWORDS));
    }
  });
  it('preserves non-ASCII characters and does not accept Unicode case aliases', () => {
    const text = 'Ab Z — é ſ K ß e\u0301 🧩';
    const mapping = generateMapping('case-compat');
    expect(encrypt(text, mapping)).toBe(old.encrypt(text, mapping));
    expect(decrypt(encrypt(text, mapping), mapping)).toBe(text);
    expect(() => keywordAlphabet('ſ')).toThrow(TypeError);
    expect(() => keywordAlphabet('K')).toThrow(TypeError);
  });
});

describe('Polish cipher profile', () => {
  it('has 32 distinct ordered letters and excludes Q, V and X', () => {
    expect(pl.letters).toBe('AĄBCĆDEĘFGHIJKLŁMNŃOÓPRSŚTUWYZŹŻ');
    expect(pl.letters.length).toBe(32);
    expect(new Set(pl.letters).size).toBe(32);
    expect(ALPHABET).toBe(ENGLISH_ALPHABET.letters);
    for (const letter of 'QVX') expect(foldLetter(letter, pl)).toBeUndefined();
    expect(foldLetter('ł', pl)).toBe('Ł');
    expect(foldLetter('l', pl)).toBe('L');
    expect(normalizeText('z\u0307', pl)).toBe('ż');
  });
  it('generates deterministic frozen derangements for 1000 randomized and daily seeds', () => {
    for (let i = 0; i < 1000; i++) {
      const seed = 'pl-test-' + i;
      const random = generateMapping(seed, pl);
      const daily = generateDailyMapping(seed, pool, pl);
      for (const mapping of [random, daily]) {
        expect(Object.keys(mapping)).toHaveLength(32);
        expect(isValidMapping(mapping, pl)).toBe(true);
        expect(Object.isFrozen(mapping)).toBe(true);
        expect(isValidMapping(mapping)).toBe(false);
      }
      expect(generateMapping(seed, pl)).toEqual(random);
      expect(generateDailyMapping(seed, pool, pl)).toEqual(daily);
    }
  });
  it.each(methods)('preserves classical %s construction', method => {
    // These two distinct keyed alphabets differ by one adjacent swap,
    // ensuring at least one valid cyclic alignment for each method.
    const a = keywordAlphabet('Ą', pl);
    const b = keywordAlphabet('A', pl);
    const plain = method === 'K2' ? pl.letters : a;
    const target = method === 'K1' ? pl.letters : method === 'K4' ? b : a;
    const mapping = generateKeyedMapping('polish-keyed', method, 'Ą', 'A', pl);
    expect(isValidMapping(mapping, pl)).toBe(true);
    expect(target + target).toContain([...plain].map(letter => mapping[letter]).join(''));
    expect(mapping).toEqual(generateKeyedMapping('polish-keyed', method, 'Ą', 'A', pl));
    const sample = 'Zażółć gęślą jaźń!';
    expect(decrypt(encrypt(sample, mapping, pl), mapping, pl)).toBe(sample);
  });
  it('validates keywords and canonical Unicode forms', () => {
    expect(keywordAlphabet('żółćż', pl).startsWith('ŻÓŁĆ')).toBe(true);
    expect(keywordAlphabet('z\u0307', pl)).toBe(keywordAlphabet('ż', pl));
    for (const invalid of ['', 'Q', 'V', 'X', 'ß', 'é', 'A B', '42']) {
      expect(() => keywordAlphabet(invalid, pl)).toThrow(TypeError);
    }
    expect(() => generateKeyedMapping('seed', 'K4', 'Ż', 'z\u0307', pl)).toThrow(RangeError);
    expect(isValidMapping(generateDailyMapping('seed', ['Ą'], pl), pl)).toBe(true);
  });
  it('preserves diacritics, case, punctuation and spaces, and compares NFC equivalents', () => {
    const mapping = generateMapping('round-trip', pl);
    const sample = 'Zażółć gęślą jaźń! Ł L — 42';
    const encoded = encrypt(sample, mapping, pl);
    expect(decrypt(encoded, mapping, pl)).toBe(sample);
    expect(encrypt(sample.normalize('NFD'), mapping, pl)).toBe(encoded);
    expect(isCorrectSolution(encoded, sample.toUpperCase().normalize('NFD'), mapping, pl)).toBe(true);
    expect(isCorrectSolution(encoded, sample.replace('Ł', 'L'), mapping, pl)).toBe(false);
    expect(isCorrectSolution(encoded, sample.replace('!', ''), mapping, pl)).toBe(false);
    expect(invertMapping(invertMapping(mapping, pl), pl)).toEqual(mapping);
    expect(() => encrypt(sample, mapping)).toThrow(TypeError);
    expect(() => encrypt(sample, generateMapping('english'), pl)).toThrow(TypeError);
  });
  it('rejects malformed Polish mappings, including unsupported and duplicate targets', () => {
    const mapping = generateMapping('validation', pl);
    expect(isValidMapping({...mapping, A: 'A'}, pl)).toBe(false);
    expect(isValidMapping({...mapping, A: 'Q'}, pl)).toBe(false);
    expect(isValidMapping({...mapping, A: 'ĄĄ'}, pl)).toBe(false);
    expect(isValidMapping({...mapping, A: mapping['Ą']}, pl)).toBe(false);
    const invalid = {...mapping};
    Object.defineProperty(invalid, 'A', {get(){throw new Error('must not invoke');}});
    expect(isValidMapping(invalid, pl)).toBe(false);
  });
});
