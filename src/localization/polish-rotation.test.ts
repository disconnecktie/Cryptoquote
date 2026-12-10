import {describe,it,expect} from 'vitest';
import {resolvePolishDaily} from './languages';
import {POLISH_ROTATION_CATALOG,POLISH_ROTATION_EPOCH} from '../data/polish-rotation';
import {POLISH_BETA_CATALOG} from '../data/polish-beta';
import {createPolishDailyResolver} from '../puzzles';
import {POLISH_PATTERNS} from '../puzzles/polishHints';

describe('Polish rotation',()=>{
  it('preserves the original beta resolver before activation',()=>{
    const legacy=createPolishDailyResolver({epoch:'2026-12-10',datasetVersion:'pl-beta-data-v1',scheduleVersion:'pl-beta-schedule-v1',keywordPoolVersion:'pl-beta-keywords-v1',catalog:POLISH_BETA_CATALOG,schedule:POLISH_BETA_CATALOG.map(q=>q.id),keywords:['SZYFR','ŻÓŁĆ','MYŚL'],patterns:POLISH_PATTERNS});
    for(const date of ['2026-12-09','2026-12-10']){
      expect(resolvePolishDaily(date).puzzle).toEqual(legacy(date).puzzle);
    }
  });
  it('uses every quotation once per cycle and accepts the historical wording',()=>{
    expect(POLISH_ROTATION_EPOCH).toBe('2026-12-11');
    const seen=new Set<string>();
    for(let i=0;i<POLISH_ROTATION_CATALOG.length;i++){
      const date=new Date(Date.parse(POLISH_ROTATION_EPOCH)+i*86400000).toISOString().slice(0,10);
      const daily=resolvePolishDaily(date);
      expect(daily.reveal().text).toBe(POLISH_ROTATION_CATALOG[i]!.text);
      expect(daily.check(daily.reveal().text).solved).toBe(true);
      expect(daily.puzzle.id).toContain('pl-rotation');
      seen.add(daily.reveal().text);
    }
    expect(seen.size).toBe(12);
    expect(resolvePolishDaily('2026-12-23').reveal().text).toBe(resolvePolishDaily(POLISH_ROTATION_EPOCH).reveal().text);
  });
});
