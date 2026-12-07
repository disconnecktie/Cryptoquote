import { describe, expect, it } from 'vitest';
import { ALPHABET, keywordAlphabet, generateKeyedMapping, generateDailyMapping, isValidMapping, encrypt, decrypt, dailySeed } from '../../src/engine';
import type { KeyedMethod } from '../../src/engine';

const methods: KeyedMethod[] = ['K1', 'K2', 'K3', 'K4'];
const pool = ['CIPHER', 'ENIGMA', 'PUZZLE', 'LOGIC', 'RIDDLE', 'KNOWLEDGE'];

describe('classical keyed substitution', () => {
  it('deduplicates keywords in first-occurrence order and appends unused letters', () => {
    expect(keywordAlphabet('Cryptoquote')).toBe('CRYPTOQUEABDFGHIJKLMNSVWXZ'); 
  });
  it('rejects empty and non-ASCII keywords', () => {
    for (const word of ['', ' ', 'A B', 'café', '123']) expect(() => keywordAlphabet(word)).toThrow(TypeError);
  });
  it.each(methods)('preserves the %s alphabet construction and round trips', method => {
    const a = keywordAlphabet('CIPHER');
    const b = keywordAlphabet('ENIGMA');
    const plain = method === 'K2' ? ALPHABET : a;
    const target = method === 'K1' ? ALPHABET : method === 'K4' ? b : a;
    const mapping = generateKeyedMapping('test', method, 'CIPHER', 'ENIGMA');
    expect(isValidMapping(mapping)).toBe(true);
    const result = [...plain].map(letter => mapping[letter]).join('');
    expect(target + target).toContain(result);
    expect(result.length).toBe(26);
    expect(decrypt(encrypt('Hello, world!', mapping), mapping)).toBe('Hello, world!');
    expect(mapping).toEqual(generateKeyedMapping('test', method, 'CIPHER', 'ENIGMA'));
  });
  it('rejects missing or equivalent K4 keywords', () => {
    expect(() => generateKeyedMapping('test', 'K4', 'CIPHER')).toThrow(TypeError);
    expect(() => generateKeyedMapping('test', 'K4', 'CIPHER', 'cipher')).toThrow(RangeError);
  });
  it('supports deterministic daily mappings across 1000 dates/seeds', () => {
    const distinct = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      const seed = dailySeed('2027-01-31', 'quote-' + i);
      const mapping = generateDailyMapping(seed, pool);
      expect(isValidMapping(mapping)).toBe(true);
      expect(mapping).toEqual(generateDailyMapping(seed, pool));
      expect(Object.isFrozen(mapping)).toBe(true);
      distinct.add(JSON.stringify(mapping));
    }
    expect(distinct.size).toBeGreaterThan(25);
  });
  it('handles a single keyword and rejects empty or invalid pools', () => {
    expect(isValidMapping(generateDailyMapping('test', ['A']))).toBe(true);
    expect(() => generateDailyMapping('test', [])).toThrow(TypeError);
    expect(() => generateDailyMapping('test', ['CIPHER', 'bad word'])).toThrow(TypeError);
  });
});
