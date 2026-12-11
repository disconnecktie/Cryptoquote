import { QUOTATIONS, DATASET_VERSION } from '../data';
import type { Quotation } from '../data';
import { ANNUAL_SCHEDULE, ANNUAL_SCHEDULE_VERSION } from '../data/annual-catalog';
import { ALPHABET, dailySeed, generateDailyMapping, encrypt, isCorrectSolution, invertMapping, POLISH_ALPHABET, normalizeText, foldLetter, type AlphabetProfile, ENGLISH_ALPHABET, keywordAlphabet } from '../engine';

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

function frequencies(text: string, profile: AlphabetProfile = ENGLISH_ALPHABET): readonly { letter: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const c of profile.id === 'en' ? text.toUpperCase() : normalizeText(text, profile)) {
    const letter = profile.id === 'en' ? (ALPHABET.includes(c) ? c : undefined) : foldLetter(c, profile);
    if (letter !== undefined) counts.set(letter, (counts.get(letter) ?? 0) + 1);
  }
  return Object.freeze([...counts].map(([letter, count]) => Object.freeze({ letter, count })).sort((a, b) => b.count - a.count || (a.letter < b.letter ? -1 : 1)));
}

/** Versioned annual schedule; dates outside the first year wrap around. */
export function createDailyPuzzle(date: string = utcDate()): DailyPuzzle {
  const quote = selectQuotation(date);
  const seed = dailySeed(date, quote.id);
  // Only editorial replacements need an extra identity segment; keep legacy sessions readable.
  const id = [SCHEDULE_VERSION, DATASET_VERSION, KEYWORD_POOL_VERSION, ...(quote.id.includes('-editorial2-') ? [quote.id] : []), date].join(':');
  return buildDaily(quote,date,id,seed,KEYWORDS,ENGLISH_ALPHABET,PATTERNS);
}

function buildDaily(quote:Quotation,date:string,id:string,seed:string,keywords:readonly string[],profile:AlphabetProfile,patterns:readonly string[]):DailyPuzzle {
  const mapping = generateDailyMapping(seed, keywords, profile);
  const ciphertext = encrypt(quote.text, mapping, profile);
  const puzzle = Object.freeze({ id, date, ciphertext });
  const frequency = frequencies(ciphertext, profile);
  if (!frequency.length) throw new RangeError('Quotation has no enciphered letters');
  // A seeded hint selects from encrypted letters actually present; difficulty never changes the mapping.
  const hintLetter = frequency[hash(seed + ':hint') % frequency.length]!.letter;
  const inverse = invertMapping(mapping, profile);
  const hint = Object.freeze({ encrypted: hintLetter, plain: inverse[hintLetter]! });
  const attribution = Object.freeze({ author: quote.displayAttribution ?? quote.author, sourceTitle: quote.sourceTitle, sourceUrl: quote.sourceUrl, sourceLocation: quote.sourceLocation });
  return Object.freeze({
    puzzle,
    assistance(difficulty: Difficulty): DifficultyAssistance {
      if (difficulty !== 'easy' && difficulty !== 'medium' && difficulty !== 'hard') throw new TypeError('Invalid difficulty');
      return Object.freeze({
        preSolved: Object.freeze(difficulty === 'hard' ? [] : [hint]),
        frequency: difficulty === 'easy' ? frequency : Object.freeze([]),
        patterns: difficulty === 'easy' ? patterns : Object.freeze([]),
      });
    },
    reveal(){return {text:quote.text,attribution};},
    check(candidate: string): { solved: false } | { solved: true; attribution: Attribution } {
      return isCorrectSolution(ciphertext, candidate, mapping, profile) ? { solved: true, attribution } : { solved: false };
    },
  });
}

/** Explicit, versioned inputs supplied by the locale layer from reviewed Polish catalogs. */
export interface PolishDailyConfig {
  readonly epoch: string;
  readonly datasetVersion: string;
  readonly scheduleVersion: string;
  readonly keywordPoolVersion: string;
  readonly catalog: readonly Quotation[];
  readonly schedule: readonly string[];
  readonly keywords: readonly string[];
  /** Reviewed Polish assistance strings supplied by the locale layer. */
  readonly patterns: readonly string[];
}

export function polishDailySeed(date:string,quoteId:string):string {
  dailySeed(date,quoteId); // Preserve Gregorian and ID validation.
  return JSON.stringify(['cryptoquote-cipher-v1','pl',date,quoteId]);
}

/** Validate the whole schedule once, snapshot its inputs, then resolve by UTC date. */
export function createPolishDailyResolver(config:PolishDailyConfig):(date?:string)=>DailyPuzzle {
  dailySeed(config.epoch,'calendar');
  for(const version of [config.datasetVersion,config.scheduleVersion,config.keywordPoolVersion]){
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(version))throw new TypeError('Invalid version token');
  }
  const byId=new Map<string,Quotation>();
  for(const record of config.catalog){
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(record.id)||byId.has(record.id))throw new RangeError('Invalid or duplicate quotation ID');
    const text=normalizeText(record.text,POLISH_ALPHABET);
    let count=0;
    for(const c of text){
      if(foldLetter(c,POLISH_ALPHABET)!==undefined){count++;continue;}
      if(!/^[0-9\x20-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E\u2018\u2019\u201A\u201C\u201D\u201E\u2013\u2014\u2026]$/u.test(c))throw new RangeError('Unsupported Polish puzzle character');
    }
    if(!count)throw new RangeError('Quotation has no enciphered letters');
    byId.set(record.id,Object.freeze({...record,text}));
  }
  const schedule=[...config.schedule];
  if(!schedule.length||schedule.length!==byId.size||new Set(schedule).size!==schedule.length||schedule.some(id=>!byId.has(id)))throw new RangeError('Schedule must contain every quotation exactly once');
  const keywords=Object.freeze([...config.keywords]);
  if(!keywords.length)throw new RangeError('Keyword pool is empty');
  for(const word of keywords)keywordAlphabet(word,POLISH_ALPHABET);
  const patterns=Object.freeze([...config.patterns]);
  const epoch=Date.parse(config.epoch+'T00:00:00.000Z');
  // Language and version tokens keep Polish records distinct from English and earlier rotations.
  const versions=['pl',config.scheduleVersion,config.datasetVersion,config.keywordPoolVersion];
  return (date=utcDate())=>{
    dailySeed(date,'calendar');
    const day=Math.round((Date.parse(date+'T00:00:00.000Z')-epoch)/DAY_MS);
    const quote=byId.get(schedule[mod(day,schedule.length)]!)!;
    const id=[...versions,quote.id,date].join(':');
    return buildDaily(quote,date,id,polishDailySeed(date,quote.id),keywords,POLISH_ALPHABET,patterns);
  };
}
