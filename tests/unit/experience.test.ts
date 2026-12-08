import {describe,it,expect} from 'vitest';
import {nextUnassigned,countdown,nextPuzzleTime} from '../../src/puzzles/experience';
describe('player experience',()=>{
 it('advances through only blank letters and wraps',()=>{
  expect(nextUnassigned(['A','B','C','D'],'A',{A:'Z',B:'Y'})).toBe('C');
  expect(nextUnassigned(['A','B','C'],'C',{C:'Z'})).toBe('A');
  expect(nextUnassigned(['A','B'],'B',{A:'Y',B:'Z'})).toBeUndefined();
  expect(nextUnassigned([],'',{})).toBeUndefined();
 });
 it('counts down to UTC midnight, rounds up and never becomes negative',()=>{
  const date='2027-01-31';
  expect(nextPuzzleTime(date)).toBe(Date.UTC(2027,1,1));
  expect(countdown(date,Date.UTC(2027,0,31,23,0,0))).toBe('01:00:00');
  expect(countdown(date,Date.UTC(2027,1,1)-1)).toBe('00:00:01');
  expect(countdown(date,Date.UTC(2027,1,1))).toBe('00:00:00');
  expect(countdown(date,Date.UTC(2027,1,1)+1)).toBe('00:00:00');
 });
});
