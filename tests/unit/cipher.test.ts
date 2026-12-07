import { describe, expect, it } from 'vitest';
import { ALPHABET, generateMapping, isValidMapping, invertMapping, encrypt, decrypt, isCorrectSolution, dailySeed } from '../../src/engine';

const rotation = Object.fromEntries([...ALPHABET].map((letter, i) => [letter, ALPHABET[(i + 1) % 26]!]));

describe('mapping generation', () => {
  it('produces complete bijective derangements across 1000 seeds', () => {
    for (let i = 0; i < 1000; i++) {
      const mapping = generateMapping('test-' + i);
      expect(isValidMapping(mapping)).toBe(true);
      expect(Object.isFrozen(mapping)).toBe(true);
    }
  });
  it('is reproducible and varies across seeds', () => {
    expect(generateMapping('sample')).toEqual(generateMapping('sample'));
    const distinct = new Set(Array.from({ length: 32 }, (_, i) => JSON.stringify(generateMapping('seed-' + i))));
    expect(distinct.size).toBeGreaterThan(25);
  });
  it('rejects empty seeds', () => {
    expect(() => generateMapping('')).toThrow(TypeError);
  });
  it('rejects malformed mappings', () => {
    const { A: omitted, ...missing } = rotation;
    expect(omitted).toBe('B');
    for (const invalid of [null, [], {}, missing, { ...rotation, A: 'A' }, { ...rotation, A: 'C' }, { ...rotation, A: 'b' }, { ...rotation, A: 'BB' }, { ...rotation, extra: 'A' }, Object.create(rotation)]) {
      expect(isValidMapping(invalid)).toBe(false);
    }
    expect(isValidMapping(rotation)).toBe(true);
  });
  it('rejects accessor properties instead of invoking getters', () => {
    const invalid = { ...rotation };
    Object.defineProperty(invalid, 'A', { get() { throw new Error('must not run'); } });
    expect(isValidMapping(invalid)).toBe(false);
  });
});
describe('encryption and validation', () => {
  it('preserves case, punctuation, spaces, digits and non-ASCII characters', () => {
    expect(encrypt('Ab z! 42 — é\nZ', rotation)).toBe('Bc a! 42 — é\nA');
    expect(encrypt('', rotation)).toBe('');
  });
  it('round trips varied strings and mappings', () => {
    for (let i = 0; i < 100; i++) {
      const mapping = generateMapping(String(i));
      const plain = 'The QUICK brown fox jumps over the lazy dog. 123 — café!';
      expect(decrypt(encrypt(plain, mapping), mapping)).toBe(plain);
      expect(invertMapping(invertMapping(mapping))).toEqual(mapping);
    }
  });
  it('rejects invalid mapping inputs', () => {
    expect(() => encrypt('ABC', {})).toThrow(TypeError);
    expect(() => decrypt('ABC', {})).toThrow(TypeError);
    expect(() => invertMapping({})).toThrow(TypeError);
  });
  it('validates full solutions, ignoring ASCII case only', () => {
    const ciphertext = encrypt('Hello, world!', rotation);
    expect(isCorrectSolution(ciphertext, 'HELLO, WORLD!', rotation)).toBe(true);
    expect(isCorrectSolution(ciphertext, 'Hello', rotation)).toBe(false);
    expect(isCorrectSolution(ciphertext, 'Hello world!', rotation)).toBe(false);
    expect(isCorrectSolution(ciphertext, 'Hallo, world!', rotation)).toBe(false);
  });
});
describe('daily seed contract', () => {
  it('uses stable date and quote identity without difficulty', () => {
    const seed = dailySeed('2027-01-31', 'quote-001');
    expect(seed).toBe('["cryptoquote-cipher-v1","2027-01-31","quote-001"]');
    expect(generateMapping(seed)).toEqual(generateMapping(dailySeed('2027-01-31', 'quote-001')));
    expect(dailySeed('2027-02-01', 'quote-001')).not.toBe(seed);
    expect(dailySeed('2027-01-31', 'quote-002')).not.toBe(seed);
  });
  it('validates calendar dates and quote IDs', () => {
    expect(() => dailySeed('2028-02-29', 'q')).not.toThrow();
    for (const date of ['2027-02-29', '2027-04-31', '2027-13-01', '2027-1-01', '0000-01-01', 'bad']) {
      expect(() => dailySeed(date, 'q')).toThrow(RangeError);
    }
    expect(() => dailySeed('2027-01-31', ' ')).toThrow(TypeError);
  });
});
