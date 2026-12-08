import {describe,it,expect} from 'vitest';
import {createDailyPuzzle} from '../../src/puzzles/daily';
import {assign,newPlay} from '../../src/puzzles/play';
import {decodeSession,freshSession,loadSession,saveSession,storageKey} from '../../src/puzzles/storage';
import type {SavedSession} from '../../src/puzzles/storage';
const daily=createDailyPuzzle('2027-01-01');
const started:SavedSession={...freshSession(daily),started:true,status:'in_progress',play:assign(newPlay('hard',[]),'A','B').state,selected:'A'};
function memory(){const data=new Map<string,string>();return {getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};}
describe('daily session persistence',()=>{
 it('preserves a selected occurrence and ignores stale indices',()=>{
  const occurrences=daily.puzzle.ciphertext.match(/[A-Za-z]/g)!.map(c=>c.toUpperCase());
  const index=occurrences.length-1;
  const state={...started,selected:occurrences[index]!,selectedIndex:index};
  expect(decodeSession(JSON.stringify(state),daily)).toEqual(state);
  expect(decodeSession(JSON.stringify({...state,selectedIndex:occurrences.length}),daily)?.selectedIndex).toBeUndefined();
 });
 it('round trips usage and cooldown without invalidating legacy or malformed optional metadata',()=>{
  const state:SavedSession={...started,play:newPlay('easy',daily.assistance('easy').preSolved),hintCount:3,hintAvailableAt:123456,hintSeen:['double:2','wrong:X:Z']};
  const store=memory();expect(saveSession(daily,store,state)).toBe(true);
  expect(loadSession(daily,store).session).toEqual(state);
  expect(decodeSession(JSON.stringify({...state,hintCount:-1}),daily)?.hintCount??0).toBe(0);
  expect(decodeSession(JSON.stringify({...state,hintSeen:['double:2','double:2','invalid',42]}),daily)?.hintSeen).toEqual(['double:2']);
  expect(decodeSession(JSON.stringify(started),daily)).toEqual(started);
 });
 it('round trips a started session and history',()=>{
  const store=memory();expect(saveSession(daily,store,started)).toBe(true);
  expect(loadSession(daily,store).session).toEqual(started);
 });
 it('isolates dates and puzzle versions',()=>{
  const store=memory();saveSession(daily,store,started);
  const tomorrow=createDailyPuzzle('2027-01-02');
  expect(loadSession(tomorrow,store).session.started).toBe(false);
  expect(decodeSession(JSON.stringify({...started,puzzleId:'old'}),daily)).toBeNull();
 });
 it('rejects duplicate substitutions and self substitutions',()=>{
  for(const guesses of [{A:'B',C:'B'},{A:'A'}]){
   expect(decodeSession(JSON.stringify({...started,play:{...started.play,guesses}}),daily)).toBeNull();
  }
 });
 it('reconstructs hints and rejects incompatible histories',()=>{
  const hints=daily.assistance('easy').preSolved;
  const state:SavedSession={...started,play:newPlay('easy',hints)};
  expect(decodeSession(JSON.stringify(state),daily)?.play.locked).toEqual(hints);
  expect(decodeSession(JSON.stringify({...state,play:{...state.play,past:[{}]}}),daily)).toBeNull();
 });
 it('recovers from corrupt JSON and storage failure',()=>{
  const store=memory();store.setItem(storageKey(daily),'not json');
  expect(loadSession(daily,store).warning).toContain('could not be restored');
  const blocked={getItem:()=>{throw Error('blocked');},setItem:()=>{throw Error('blocked');}};
  expect(loadSession(daily,blocked).session.started).toBe(false);
  expect(saveSession(daily,blocked,started)).toBe(false);
 });
 it('rejects inconsistent solved status and invalid elapsed time',()=>{
  expect(decodeSession(JSON.stringify({...started,status:'solved'}),daily)).toBeNull();
  expect(decodeSession(JSON.stringify({...started,elapsedMs:-1}),daily)).toBeNull();
 });
});
