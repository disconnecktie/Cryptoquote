import { describe, expect, it } from 'vitest';
import { ANNUAL_QUOTATIONS, ANNUAL_SCHEDULE } from '../../src/data/annual-catalog';
import { validateQuotations } from '../../src/data';
import { dailySeed, generateDailyMapping, encrypt, isCorrectSolution } from '../../src/engine';
import { KEYWORDS, createDailyPuzzle } from '../../src/puzzles';

describe('active annual review catalog', () => {
  it('meets the existing quotation policy structurally', () => {
    expect(ANNUAL_QUOTATIONS).toHaveLength(365);
    expect(validateQuotations(ANNUAL_QUOTATIONS)).toEqual([]);
  });
  it('schedules each quotation exactly once with balanced spacing', () => {
    const byId = new Map<string, (typeof ANNUAL_QUOTATIONS)[number]>(ANNUAL_QUOTATIONS.map(q => [q.id, q]));
    expect(ANNUAL_SCHEDULE).toHaveLength(365);
    expect(new Set(ANNUAL_SCHEDULE)).toEqual(new Set(byId.keys()));
    const last = new Map<string, number>();
    const counts = {easy: 0, medium: 0, hard: 0};
    let previousHard = false;
    for (const [i, id] of ANNUAL_SCHEDULE.entries()) {
      const q = byId.get(id)!;
      expect(q).toBeDefined();
      expect(i - (last.get(q.author) ?? -365)).toBeGreaterThanOrEqual(4);
      last.set(q.author, i);
      expect(previousHard && q.quotationDifficulty === 'hard').toBe(false);
      previousHard = q.quotationDifficulty === 'hard';
      counts[q.quotationDifficulty]++;
    }
    expect(counts).toEqual({easy:110, medium:182, hard:73});
  });
  it('isolates replacement session identities without invalidating retained puzzles', () => {
    const replacements = ANNUAL_QUOTATIONS.filter(q => q.id.includes('-editorial2-'));
    expect(replacements).toHaveLength(15);
    expect(ANNUAL_QUOTATIONS.filter(q => !q.id.includes('-editorial2-'))).toHaveLength(350);
    for (const [i, id] of ANNUAL_SCHEDULE.entries()) {
      const date = new Date(Date.UTC(2027, 0, i + 1)).toISOString().slice(0, 10);
      const legacy = 'annual-schedule-1:annual-review-1:keywords-v1:' + date;
      const expected = id.includes('-editorial2-') ? 'annual-schedule-1:annual-review-1:keywords-v1:' + id + ':' + date : legacy;
      expect(createDailyPuzzle(date).puzzle.id).toBe(expected);
    }
  });
  it('round-trips every scheduled quotation through the existing engine', () => {
    const byId = new Map<string, (typeof ANNUAL_QUOTATIONS)[number]>(ANNUAL_QUOTATIONS.map(q => [q.id, q]));
    for (const [i, id] of ANNUAL_SCHEDULE.entries()) {
      const q = byId.get(id)!;
      const date = new Date(Date.UTC(2027, 0, i + 1)).toISOString().slice(0, 10);
      const mapping = generateDailyMapping(dailySeed(date, id), KEYWORDS);
      const ciphertext = encrypt(q.text, mapping);
      expect(ciphertext).not.toBe(q.text);
      expect(isCorrectSolution(ciphertext, q.text, mapping)).toBe(true);
      expect(isCorrectSolution(ciphertext, '', mapping)).toBe(false);
    }
  });
});
