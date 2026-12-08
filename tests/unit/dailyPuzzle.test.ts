import { describe, expect, it } from 'vitest';
import { QUOTATIONS } from '../../src/data';
import { ANNUAL_SCHEDULE } from '../../src/data/annual-catalog';
import { dailySeed, generateDailyMapping, encrypt, invertMapping } from '../../src/engine';
import { createDailyPuzzle, selectQuotation, utcDate, KEYWORDS } from '../../src/puzzles';

const date = '2027-01-31';
const dateAt = (offset: number) => new Date(Date.UTC(2027, 0, 1 + offset)).toISOString().slice(0, 10);

describe('daily schedule', () => {
  it('rolls over precisely at midnight UTC regardless of supplied time zone', () => {
    expect(utcDate(new Date('2027-01-31T18:59:59-05:00'))).toBe('2027-01-31');
    expect(utcDate(new Date('2027-01-31T19:00:00-05:00'))).toBe('2027-02-01');
    expect(() => utcDate(new Date(NaN))).toThrow(RangeError);
  });
  it('uses every quotation once per cycle, including across the cycle boundary', () => {
    const n = QUOTATIONS.length;
    const first = Array.from({length:n}, (_, i) => selectQuotation(dateAt(i)).id);
    const second = Array.from({length:n}, (_, i) => selectQuotation(dateAt(i+n)).id);
    expect(new Set(first).size).toBe(n);
    expect(first).toEqual(ANNUAL_SCHEDULE);
    expect(second).toEqual(first);
    expect(first[n-1]).not.toBe(second[0]);
    expect(selectQuotation(dateAt(-1)).id).toBe(first[n-1]);
  });
  it('is stable across catalog ordering and rejects invalid input', () => {
    expect(selectQuotation(date, [...QUOTATIONS].reverse())).toEqual(selectQuotation(date));
    expect(() => selectQuotation(date, [])).toThrow(RangeError);
    expect(() => selectQuotation(date, [QUOTATIONS[0]!, QUOTATIONS[0]!])).toThrow(RangeError);
    expect(() => selectQuotation('2027-02-29')).toThrow(RangeError);
  });
  it('produces stable public puzzle identity and integrates the classical engine', () => {
    const a = createDailyPuzzle(date);
    const b = createDailyPuzzle(date);
    const quote = selectQuotation(date);
    expect(a.puzzle).toEqual(b.puzzle);
    expect(a.puzzle.ciphertext).toBe(encrypt(quote.text, generateDailyMapping(dailySeed(date, quote.id), KEYWORDS)));
    expect(a.puzzle.id).not.toBe(createDailyPuzzle('2027-02-01').puzzle.id);
    expect(Object.keys(a.puzzle).sort()).toEqual(['ciphertext','date','id']);
  });
});

describe('difficulty and attribution', () => {
  it('shares one mapping and the same hint across assisted levels', () => {
    const daily = createDailyPuzzle(date);
    const before = daily.puzzle.ciphertext;
    const hard = daily.assistance('hard');
    const medium = daily.assistance('medium');
    const easy = daily.assistance('easy');
    expect(hard).toEqual({preSolved:[],frequency:[],patterns:[]});
    expect(medium.preSolved).toHaveLength(1);
    expect(medium.frequency).toEqual([]);
    expect(medium.patterns).toEqual([]);
    expect(easy.preSolved).toEqual(medium.preSolved);
    const hint = easy.preSolved[0]!;
    const inverse = invertMapping(generateDailyMapping(dailySeed(date, selectQuotation(date).id), KEYWORDS));
    expect(hint.plain).toBe(inverse[hint.encrypted]);
    expect(before.toUpperCase()).toContain(hint.encrypted);
    expect(easy.frequency.reduce((sum, entry) => sum + entry.count, 0)).toBe((before.match(/[A-Za-z]/g) ?? []).length);
    expect(easy.patterns.length).toBeGreaterThan(0);
    expect(daily.puzzle.ciphertext).toBe(before);
    expect(createDailyPuzzle(date).assistance('easy')).toEqual(easy);
  });
  it('only returns attribution for correct full solutions', () => {
    const daily = createDailyPuzzle(date);
    const quote = selectQuotation(date);
    expect(daily.check('')).toEqual({solved:false});
    expect(daily.check(quote.text.replace(/[A-Za-z]/, c => c.toUpperCase() === 'A' ? 'B' : 'A'))).toEqual({solved:false});
    expect(daily.check(quote.text)).toEqual({solved:true, attribution:{author:quote.displayAttribution ?? quote.author,sourceTitle:quote.sourceTitle,sourceUrl:quote.sourceUrl,sourceLocation:quote.sourceLocation}});
    expect(JSON.stringify(daily.puzzle)).not.toContain(quote.author);
  });
  it('rejects unknown difficulty', () => {
    expect(() => createDailyPuzzle(date).assistance('invalid' as 'hard')).toThrow(TypeError);
  });
});
