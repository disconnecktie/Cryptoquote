/** English ASCII monoalphabetic substitution, plaintext -> ciphertext. */
export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export type CipherMapping = Readonly<Record<string, string>>;

/** FNV-1a over UTF-16 code units. Stable, non-cryptographic seed hash. */
function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
}

/** Mulberry32: reproducible unsigned 32-bit pseudorandom stream. */
function seededRandom(seed: string): () => number {
  let state = hashSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isValidMapping(value: unknown): value is CipherMapping {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const keys = Reflect.ownKeys(value);
  if (keys.length !== ALPHABET.length) return false;
  const outputs = new Set<string>();
  for (const letter of ALPHABET) {
    const descriptor = Object.getOwnPropertyDescriptor(value, letter);
    if (!descriptor || !('value' in descriptor)) return false;
    const target: unknown = descriptor.value;
    if (typeof target !== 'string' || !/^[A-Z]$/.test(target) || target === letter || outputs.has(target)) return false;
    outputs.add(target);
  }
  return true;
}

function requireMapping(mapping: unknown): asserts mapping is CipherMapping {
  if (!isValidMapping(mapping)) throw new TypeError('Expected a complete A-Z bijection without self-mappings');
}

/**
 * Deterministic Fisher-Yates shuffle with rejection of fixed points.
 * Bounded retries; a nonzero rotation provides a valid fallback.
 * Not intended for cryptographic security.
 */
export function generateMapping(seed: string): CipherMapping {
  if (typeof seed !== 'string' || seed.length === 0) throw new TypeError('Seed must be a nonempty string');
  const random = seededRandom(seed);
  let shuffled: string[] = [];
  for (let attempt = 0; attempt < 128; attempt++) {
    shuffled = [...ALPHABET];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
    }
    if (shuffled.every((letter, i) => letter !== ALPHABET[i])) {
      return Object.freeze(Object.fromEntries([...ALPHABET].map((letter, i) => [letter, shuffled[i]!])));
    }
  }
  const shift = 1 + Math.floor(random() * 25);
  return Object.freeze(Object.fromEntries([...ALPHABET].map((letter, i) => [letter, ALPHABET[(i + shift) % 26]!])));
}

function substitute(text: string, mapping: CipherMapping): string {
  return text.replace(/[A-Za-z]/g, letter => {
    const target = mapping[letter.toUpperCase()]!;
    return letter === letter.toLowerCase() ? target.toLowerCase() : target;
  });
}

export function encrypt(text: string, mapping: CipherMapping): string {
  requireMapping(mapping);
  return substitute(text, mapping);
}

export function invertMapping(mapping: CipherMapping): CipherMapping {
  requireMapping(mapping);
  return Object.freeze(Object.fromEntries([...ALPHABET].map(letter => [mapping[letter]!, letter])));
}

export function decrypt(text: string, mapping: CipherMapping): string {
  return substitute(text, invertMapping(mapping));
}

/** Check a complete textual solution, ignoring ASCII letter case only. */
export function isCorrectSolution(ciphertext: string, candidate: string, mapping: CipherMapping): boolean {
  const foldAscii = (text: string) => text.replace(/[a-z]/g, letter => letter.toUpperCase());
  return foldAscii(decrypt(ciphertext, mapping)) === foldAscii(candidate);
}

/**
 * Versioned, unambiguous seed contract. Date is a validated Gregorian YYYY-MM-DD.
 * Difficulty is intentionally absent; quote IDs must remain stable.
 */
export function dailySeed(date: string, quoteId: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000')) throw new RangeError('Expected a YYYY-MM-DD date');
  const parsed = new Date(date + 'T00:00:00.000Z');
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) throw new RangeError('Invalid calendar date');
  if (typeof quoteId !== 'string' || !quoteId.trim()) throw new TypeError('Quote ID must not be empty');
  return JSON.stringify(['cryptoquote-cipher-v1', date, quoteId]);
}
