import { describe, expect, it } from 'vitest';
import { ANNUAL_QUOTATIONS, ANNUAL_SCHEDULE } from '../../src/data/annual-catalog';
import { validateQuotations } from '../../src/data';
import { dailySeed, generateDailyMapping, encrypt, isCorrectSolution } from '../../src/engine';
import { KEYWORDS } from '../../src/puzzles';

describe('annual review catalog (not yet active)', () => {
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
