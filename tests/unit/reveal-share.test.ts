import {describe,it,expect} from 'vitest';
import {createDailyPuzzle} from '../../src/puzzles/daily';
import {freshSession,decodeSession} from '../../src/puzzles/storage';
import type {SavedSession} from '../../src/puzzles/storage';
import {summarize} from '../../src/puzzles/statistics';
import {resultText} from '../../src/puzzles/share';
const daily=createDailyPuzzle('2027-01-01');
const revealed:SavedSession={...freshSession(daily),started:true,status:'revealed',elapsedMs:5000};
describe('reveal and share outcomes',()=>{
 it('restores a revealed attempt without awarding a solve',()=>{
  expect(decodeSession(JSON.stringify(revealed),daily)).toEqual(revealed);
  expect(summarize([revealed],daily.puzzle.date)).toMatchObject({started:1,solved:0,current:0,longest:0,best:null});
  expect(resultText(revealed)).toBeNull();
 });
 it('rejects a reveal before starting',()=>{
  expect(decodeSession(JSON.stringify({...revealed,started:false,elapsedMs:0}),daily)).toBeNull();
 });
 it('returns the actual quotation only through explicit reveal',()=>{
  expect(daily.check(daily.reveal().text).solved).toBe(true);
 });
 it('shares only an allowlist of result fields',()=>{
  const solved:SavedSession={...revealed,status:'solved'};
  expect(resultText(solved)).toBe('🧩 Cryptoquote · 2027-01-01 (UTC)\n✓ Solved · Hard · 00:05\nhttps://telaryn.app/cryptoquote/');
  expect(resultText(solved,3)).toContain('🔥 3-day streak');
  expect(resultText(solved,1)).not.toContain('streak');
  expect(resultText({...solved,elapsedMs:0})).not.toContain('00:00');
  expect(resultText({...solved,status:'in_progress'})).toBeNull();
 });
});
