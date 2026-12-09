// Frozen daily algorithm from v1.1.2; imports current catalog, which is unchanged in this PR.
import { QUOTATIONS, DATASET_VERSION } from '../../src/data';
import type { Quotation } from '../../src/data';
import { ANNUAL_SCHEDULE, ANNUAL_SCHEDULE_VERSION } from '../../src/data/annual-catalog';
import { ALPHABET, dailySeed, generateDailyMapping, encrypt, isCorrectSolution, invertMapping } from './english-v112-cipher';

export type Difficulty = 'easy' | 'medium' | 'hard';
export const SCHEDULE_VERSION = ANNUAL_SCHEDULE_VERSION;
export const KEYWORD_POOL_VERSION = 'keywords-v1';
export const KEYWORDS = Object.freeze(['CIPHER', 'ENIGMA', 'PUZZLE', 'LOGIC', 'RIDDLE', 'KNOWLEDGE', 'COMPASS', 'HORIZON', 'JOURNEY', 'ORCHARD', 'LANTERN', 'MOSAIC', 'BRIDGE', 'WISDOM', 'QUARTZ', 'FALCON']);
const DAY_MS = 86400000;
const EPOCH = Date.UTC(2027, 0, 1);

export interface PublicPuzzle {
  readonly id: string;
  readonly date: string;
  readonly ciphertext: string;
}
export interface Substitution {
  readonly encrypted: string;
  readonly plain: string;
}
export interface DifficultyAssistance {
  readonly preSolved: readonly Substitution[];
  readonly frequency: readonly { letter: string; count: number }[];
  readonly patterns: readonly string[];
}
export interface Attribution {
  readonly author: string;
  readonly sourceTitle: string;
  readonly sourceUrl: string;
  readonly sourceLocation: string;
}
export interface DailyPuzzle {
  readonly puzzle: PublicPuzzle;
  assistance(difficulty: Difficulty): DifficultyAssistance;
  reveal(): {text:string; attribution:Attribution};
  check(candidate: string): { solved: false } | { solved: true; attribution: Attribution };
}

export function utcDate(now: Date = new Date()): string {
  if (!Number.isFinite(now.getTime())) throw new RangeError('Invalid date');
  const result = now.toISOString().slice(0, 10);
  dailySeed(result, 'calendar');
  return result;
}

function dayIndex(date: string): number {
  dailySeed(date, 'calendar');
  return Math.round((Date.parse(date + 'T00:00:00.000Z') - EPOCH) / DAY_MS);
}

function mod(value: number, length: number): number {
  return ((value % length) + length) % length;
}

function hash(text: string): number {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  return value >>> 0;
}

/** Stable order independent of input array ordering. No repeats until the catalog cycles. */
export function selectQuotation(date: string, catalog: readonly Quotation[] = QUOTATIONS): Quotation {
  const day = dayIndex(date);
  if (!catalog.length) throw new RangeError('Quotation catalog is empty');
  if (new Set(catalog.map(q => q.id)).size !== catalog.length) throw new RangeError('Duplicate quotation IDs');
  const byId = new Map(catalog.map(q => [q.id, q]));
  if (catalog.length === ANNUAL_SCHEDULE.length && ANNUAL_SCHEDULE.every(id => byId.has(id))) {
    return byId.get(ANNUAL_SCHEDULE[mod(day, ANNUAL_SCHEDULE.length)]!)!;
  }
  const order = [...catalog].sort((a, b) => {
    const diff = hash(SCHEDULE_VERSION + ':' + a.id) - hash(SCHEDULE_VERSION + ':' + b.id);
    return diff || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  });
  return order[mod(day, order.length)]!;
}

const PATTERNS = Object.freeze(['Common single-letter words: A, I', 'Common pairs: TH, HE, IN, ER, AN', 'Common triples: THE, AND, ING', 'Look for repeated letters and word endings.']);

function frequencies(text: string): readonly { letter: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const letter of text.toUpperCase()) {
    if (ALPHABET.includes(letter)) counts.set(letter, (counts.get(letter) ?? 0) + 1);
  }
  return Object.freeze([...counts].map(([letter, count]) => Object.freeze({ letter, count })).sort((a, b) => b.count - a.count || (a.letter < b.letter ? -1 : 1)));
}

/** Versioned annual schedule; dates outside the first year wrap around. */
export function createDailyPuzzle(date: string = utcDate()): DailyPuzzle {
  const quote = selectQuotation(date);
  const seed = dailySeed(date, quote.id);
  const mapping = generateDailyMapping(seed, KEYWORDS);
  const ciphertext = encrypt(quote.text, mapping);
  const puzzle = Object.freeze({ id: [SCHEDULE_VERSION, DATASET_VERSION, KEYWORD_POOL_VERSION, ...(quote.id.includes('-editorial2-') ? [quote.id] : []), date].join(':'), date, ciphertext });
  const frequency = frequencies(ciphertext);
  if (!frequency.length) throw new RangeError('Quotation has no enciphered letters');
  const hintLetter = frequency[hash(seed + ':hint') % frequency.length]!.letter;
  const inverse = invertMapping(mapping);
  const hint = Object.freeze({ encrypted: hintLetter, plain: inverse[hintLetter]! });
  const attribution = Object.freeze({ author: quote.displayAttribution ?? quote.author, sourceTitle: quote.sourceTitle, sourceUrl: quote.sourceUrl, sourceLocation: quote.sourceLocation });
  return Object.freeze({
    puzzle,
    assistance(difficulty: Difficulty): DifficultyAssistance {
      if (difficulty !== 'easy' && difficulty !== 'medium' && difficulty !== 'hard') throw new TypeError('Invalid difficulty');
      return Object.freeze({
        preSolved: Object.freeze(difficulty === 'hard' ? [] : [hint]),
        frequency: difficulty === 'easy' ? frequency : Object.freeze([]),
        patterns: difficulty === 'easy' ? PATTERNS : Object.freeze([]),
      });
    },
    reveal(){return {text:quote.text,attribution};},
    check(candidate: string): { solved: false } | { solved: true; attribution: Attribution } {
      return isCorrectSolution(ciphertext, candidate, mapping) ? { solved: true, attribution } : { solved: false };
    },
  });
}
