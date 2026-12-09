// Frozen compatibility oracle from v1.1.2 (f4f858c). Do not refactor with production code.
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

/** Classical keyed alphabets: K1 plaintext, K2 ciphertext, K3 shared, K4 distinct. */
export type KeyedMethod = 'K1' | 'K2' | 'K3' | 'K4';

export function keywordAlphabet(keyword: string): string {
  if (typeof keyword !== 'string' || !/^[A-Za-z]+$/.test(keyword)) {
    throw new TypeError('Keyword must contain only ASCII letters');
  }
  return [...new Set(keyword.toUpperCase() + ALPHABET)].join('');
}

/**
 * Construct a classical keyed substitution using a deterministic alignment.
 * Try every cyclic alignment in seeded order; reject fixed points.
 * Some alphabet pairs have no valid cyclic alignment, so reject those
 * explicitly rather than silently switching to an unrelated cipher.
 */
export function generateKeyedMapping(seed: string, method: KeyedMethod, keyword: string, secondKeyword?: string): CipherMapping {
  if (typeof seed !== 'string' || !seed.length) throw new TypeError('Seed must be a nonempty string');
  const keyed = keywordAlphabet(keyword);
  let plain: string;
  let cipher: string;
  switch (method) {
    case 'K1': plain = keyed; cipher = ALPHABET; break;
    case 'K2': plain = ALPHABET; cipher = keyed; break;
    case 'K3': plain = keyed; cipher = keyed; break;
    case 'K4':
      if (secondKeyword === undefined) throw new TypeError('K4 requires a second keyword');
      plain = keyed; cipher = keywordAlphabet(secondKeyword);
      if (plain === cipher) throw new RangeError('K4 requires distinct keyed alphabets');
      break;
    default: throw new TypeError('Unknown keyed cipher method');
  }
  const random = seededRandom(JSON.stringify(['keyed-v1', seed, method, plain, cipher]));
  const start = Math.floor(random() * 26);
  for (let i = 0; i < 26; i++) {
    const offset = (start + i) % 26;
    const mapping = Object.fromEntries([...plain].map((letter, j) => [letter, cipher[(j + offset) % 26]!]));
    if (isValidMapping(mapping)) return Object.freeze(mapping);
  }
  throw new RangeError('No fixed-point-free alignment for these keyed alphabets');
}

/**
 * Select the daily classical method and keywords deterministically.
 * The ordered keyword pool is part of the versioned compatibility contract.
 * Retry incompatible alignments; K3 guarantees a keyed, valid fallback.
 */
export function generateDailyMapping(seed: string, keywords: readonly string[]): CipherMapping {
  if (typeof seed !== 'string' || !seed.length) throw new TypeError('Seed must be a nonempty string');
  if (!Array.isArray(keywords) || !keywords.length) throw new TypeError('At least one keyword is required');
  const pool = [...new Map(keywords.map(word => [keywordAlphabet(word), word])).values()];
  const random = seededRandom(JSON.stringify(['daily-keyed-v1', seed]));
  const methods: KeyedMethod[] = pool.length > 1 ? ['K1', 'K2', 'K3', 'K4'] : ['K1', 'K2', 'K3'];
  const start = Math.floor(random() * methods.length);
  const firstIndex = Math.floor(random() * pool.length);
  const first = pool[firstIndex]!;
  const second = pool.length > 1 ? pool[(firstIndex + 1 + Math.floor(random() * (pool.length - 1))) % pool.length]! : undefined;
  for (let i = 0; i < methods.length; i++) {
    const method = methods[(start + i) % methods.length]!;
    try {
      return generateKeyedMapping(seed, method, first, second);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  // K3 with a nonzero shift always succeeds, even with a one-word pool.
  return generateKeyedMapping(seed, 'K3', first);
}
