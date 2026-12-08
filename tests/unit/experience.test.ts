import {describe,it,expect} from 'vitest';
import {nextBlankOccurrence,countdown,nextPuzzleTime} from '../../src/puzzles/experience';
describe('player experience',()=>{
 it('advances from the selected occurrence, skips filled letters and wraps',()=>{
  expect(nextBlankOccurrence(['A','B','C','A','D'],3,{A:'Z',B:'Y'})).toBe(4);
  expect(nextBlankOccurrence(['A','B','C','A','D'],3,{A:'Z',D:'Y'})).toBe(1);
  expect(nextBlankOccurrence(['A','B','C'],2,{C:'Z'})).toBe(0);
  expect(nextBlankOccurrence(['A','B'],1,{A:'Y',B:'Z'})).toBeUndefined();
  expect(nextBlankOccurrence([],-1,{})).toBeUndefined();
  expect(nextBlankOccurrence(['A','B'],-1,{A:'Y'})).toBe(1);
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
