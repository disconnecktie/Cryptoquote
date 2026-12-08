import {describe,it,expect} from 'vitest';
import {contextualHints,nextContextHint,hintWaitSeconds,HINT_COOLDOWN_MS} from '../../src/puzzles/hints';
import {createDailyPuzzle} from '../../src/puzzles';

describe('contextual coaching',()=>{
 it('rounds cooldown up until the deadline and bounds clock rollback',()=>{
  expect(hintWaitSeconds(1000+HINT_COOLDOWN_MS,1000)).toBe(30);
  expect(hintWaitSeconds(31000,30999)).toBe(1);
  expect(hintWaitSeconds(31000,31000)).toBe(0);
  expect(hintWaitSeconds(31000,0)).toBe(30);
 });
 it('identifies incorrect guesses without returning correct substitutions',()=>{
  const guesses=Object.freeze({X:'Z'});
  const hint=nextContextHint('X QMM','I ALL',guesses,[]);
  expect(hint.kind).toBe('reconsider');
  expect(hint.letters).toEqual(['X']);
  expect(hint.message).toContain('encrypted X');
  expect(hint.message).not.toContain('X = I');
  expect(guesses).toEqual({X:'Z'});
 });
 it('supports contextual patterns, apostrophes, doubles and frequency',()=>{
  const hints=contextualHints("X QMM Z'V QPQ","I ALL I'M ADA",{});
  expect(hints.map(h=>h.kind)).toEqual(expect.arrayContaining(['single','contraction','double','pattern','frequency']));
  expect(hints.find(h=>h.kind==='single')?.wordIndex).toBe(0);
  expect(hints.find(h=>h.kind==='double')?.wordIndex).toBe(2);
 });
 it('skips solved doubles and apostrophe endings in otherwise incomplete words',()=>{
  const hints=contextualHints("XQZMM Y'V","STILL I'M",{M:'L',V:'M'});
  expect(hints.some(h=>h.kind==='double')).toBe(false);
  expect(hints.some(h=>h.kind==='contraction')).toBe(false);
  expect(hints.some(h=>h.kind==='frequency'&&h.letters.includes('M'))).toBe(false);
 });
 it('prioritizes near-complete words and remembers prior clues after unrelated edits',()=>{
  const args=['X QMM ZPV','I ALL DOG',{Q:'A'}] as const;
  const first=nextContextHint(...args,[]);
  expect(first.kind).toBe('partial');
  const next=nextContextHint(args[0],args[1],{Q:'A',Z:'D'},[first.id]);
  expect(next.id).not.toBe(first.id);
  expect(nextContextHint('X QMM','I ALL',{X:'Z'},[]).id).not.toBe(nextContextHint('X QMM','I ALL',{X:'Y'},[]).id);
 });
 it('targets unresolved repeated letters rather than unrelated blanks',()=>{
  const hint=contextualHints('XQZMM','STILL',{}).find(h=>h.kind==='double');
  expect(hint?.letters).toEqual(['M']);
 });
 it('finds a nearly completed word and excludes incorrect words',()=>{
  expect(contextualHints('QMM','ALL',{Q:'A'}).some(h=>h.kind==='partial')).toBe(true);
  expect(contextualHints('QMM','ALL',{Q:'B'}).some(h=>h.wordIndex!==undefined)).toBe(false);
 });
 it('cycles distinct hints deterministically, then returns a fallback',()=>{
  const args=['X QMM','I ALL',{}] as const;
  const hints=contextualHints(...args);
  const seen:string[]=[];
  for(const expected of hints){
   const next=nextContextHint(...args,seen);
   expect(next).toEqual(expected);seen.push(next.id);
  }
  expect(nextContextHint(...args,seen).kind).toBe('fallback');
  expect(nextContextHint(...args,[])).toEqual(hints[0]);
  expect(nextContextHint('X','I',{X:'I'},[]).kind).toBe('fallback');
 });
 it('works with the full annual catalog without altering puzzle state',()=>{
  for(let i=0;i<365;i++){
   const day=new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10);
   const daily=createDailyPuzzle(day);
   const guesses=Object.freeze(Object.fromEntries(daily.assistance('easy').preSolved.map(h=>[h.encrypted,h.plain])));
   const before=JSON.stringify(guesses);
   const hints=contextualHints(daily.puzzle.ciphertext,daily.reveal().text,guesses);
   expect(hints.length).toBeGreaterThan(0);
   expect(hints.some(h=>h.kind==='reconsider')).toBe(false);
   expect(JSON.stringify(guesses)).toBe(before);
   for(const h of hints){
    if(h.wordIndex!==undefined)expect(daily.puzzle.ciphertext.split(/(\s+)/)[h.wordIndex]).toBeTruthy();
    expect(h.letters.every(c=>!guesses[c])).toBe(true);
   }
  }
 });
});
