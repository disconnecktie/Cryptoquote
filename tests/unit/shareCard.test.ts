import {describe,it,expect} from 'vitest';
import {achievement,cardLabels,CARD_DIMENSIONS} from '../../src/puzzles/shareCard';
import {createDailyPuzzle} from '../../src/puzzles/daily';
import {freshSession} from '../../src/puzzles/storage';
import type {SavedSession} from '../../src/puzzles/storage';
const base=freshSession(createDailyPuzzle('2027-01-01'));
const solved:SavedSession={...base,started:true,status:'solved',elapsedMs:272000};
describe('achievement card data',()=>{
 it('only permits completed solves',()=>{
  expect(achievement(base,0)).toBeNull();
  expect(achievement({...solved,status:'revealed'},0)).toBeNull();
  expect(achievement({...solved,status:'in_progress'},0)).toBeNull();
  expect(achievement({...solved,started:false},0)).toBeNull();
 });
 it('projects an explicit allowlist, excluding puzzle IDs, guesses and history',()=>{
  const result=achievement(solved,3)!;
  expect(result).toEqual({date:'2027-01-01',difficulty:'hard',status:'solved',elapsedMs:272000,streak:3});
  expect(cardLabels(result)).toEqual({date:'2027-01-01 · UTC',difficulty:'HARD',state:'CHALLENGE COMPLETED',time:'04:32',streak:'3 DAY STREAK',url:'telaryn.app/cryptoquote/'});
 });
 it('handles unknown time and absent or singular streak',()=>{
  expect(cardLabels(achievement({...solved,elapsedMs:0},0)!).time).toBe('Not recorded');
  expect(cardLabels(achievement(solved,0)!).streak).toBe('');
  expect(cardLabels(achievement(solved,1)!).streak).toBe('1 DAY STREAK');
 });
 it('uses exact required dimensions',()=>{
  expect(CARD_DIMENSIONS).toEqual({story:{width:1080,height:1920},feed:{width:1080,height:1350}});
 });
});
