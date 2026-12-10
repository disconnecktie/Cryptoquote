import {describe,it,expect} from 'vitest';
import {languages,defaultLanguage} from './languages';
import {POLISH_BETA_CATALOG} from '../data/polish-beta';
describe('Polish beta',()=>{
  it('exposes authentic Polish content without changing the English default',()=>{
    expect(defaultLanguage.id).toBe('en');
    const pl=languages.find(x=>x.id==='pl')!;
    const daily=pl.resolve('2026-12-10');
    expect(daily.reveal().text).toBe(POLISH_BETA_CATALOG[0]!.text);
    expect(daily.check(daily.reveal().text).solved).toBe(true);
    expect(daily.puzzle.id).toContain('pl-beta');
    expect(daily.puzzle.id).not.toBe(defaultLanguage.resolve('2026-12-10').puzzle.id);
    expect(daily.reveal().attribution.author).toBe('Tadeusz Boy-Żeleński');
  });
});
