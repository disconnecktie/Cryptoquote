import {describe,it,expect} from 'vitest';
import {createDailyPuzzle} from '../../src/puzzles/daily';
import type {Difficulty} from '../../src/puzzles/daily';
import {freshSession} from '../../src/puzzles/storage';
import type {SavedSession} from '../../src/puzzles/storage';
import {newPlay} from '../../src/puzzles/play';
import {summarize,formatTime} from '../../src/puzzles/statistics';
function record(date:string,d:Difficulty,ms:number,status:SavedSession['status']='solved'):SavedSession{
 const daily=createDailyPuzzle(date);
 return {...freshSession(daily),started:status!=='ready',status,elapsedMs:ms,play:newPlay(d,daily.assistance(d).preSolved)};
}
describe('local statistics',()=>{
 it('counts requests on unfinished attempts but averages completed Easy solves only',()=>{
  const a={...record('2027-01-01','easy',1000),hintCount:2};
  const b=record('2027-01-02','easy',1000);
  const c={...record('2027-01-03','easy',1000,'in_progress'),hintCount:5};
  expect(summarize([a,b,c,c],'2027-01-03')).toMatchObject({hintCount:7,averageHints:1});
  expect(summarize([a,b,c],'2027-01-03','hard')).toMatchObject({hintCount:0,averageHints:null});
 });
 it('credits one result per date and separates difficulty streaks',()=>{
  const r=[record('2027-01-01','hard',2000),record('2027-01-02','hard',3000),record('2027-01-03','medium',4000)];
  expect(summarize([...r,r[2]!],'2027-01-03')).toMatchObject({started:3,solved:3,current:3,longest:3,rate:100,best:2000,average:3000});
  expect(summarize(r,'2027-01-03','hard')).toMatchObject({solved:2,current:2,longest:2});
  expect(summarize(r,'2027-01-04','hard').current).toBe(0);
 });
 it('breaks streaks on gaps and excludes unfinished results from solves',()=>{
  const r=[record('2027-01-01','easy',0),record('2027-01-03','easy',6000),record('2027-01-04','easy',1000,'in_progress')];
  expect(summarize(r,'2027-01-04')).toMatchObject({started:3,solved:2,rate:67,current:1,longest:1,best:6000,average:6000});
  expect(summarize(r,'2027-01-05').current).toBe(0);
 });
 it('handles empty records and unknown historic times',()=>{
  expect(summarize([],'2027-01-01')).toMatchObject({solved:0,best:null,average:null,current:0});
  expect(summarize([record('2027-01-01','hard',0)],'2027-01-01').best).toBeNull();
  expect(formatTime(125999)).toBe('02:05');
 });
});
