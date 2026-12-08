import {describe,it,expect} from 'vitest';
import {newPlay,assign,undo,redo,reset,changeDifficulty,candidate} from '../../src/puzzles/play';
describe('player state',()=>{
  it('enforces one-to-one guesses and rejects self mapping',()=>{
    const s=assign(newPlay('hard',[]),'A','B').state;
    expect(assign(s,'C','B').state).toBe(s);
    expect(assign(s,'C','C').error).not.toBe('');
    expect(candidate('AA!',s.guesses)).toBe('BB!');
    expect(candidate('AC',s.guesses)).toBeNull();
  });
  it('supports undo, redo, clear and reset',()=>{
    const s=assign(newPlay('hard',[]),'A','B').state;
    expect(undo(s).guesses).toEqual({});
    expect(redo(undo(s)).guesses).toEqual({A:'B'});
    expect(assign(s,'A','').state.guesses).toEqual({});
    expect(reset(s).guesses).toEqual({});
  });
  it('retains nonconflicting guesses when reducing difficulty and locks hints',()=>{
    let s=assign(newPlay('hard',[]),'A','B').state;
    s=assign(s,'C','D').state;
    const next=changeDifficulty(s,'medium',[{encrypted:'E',plain:'B'}]);
    expect(next.guesses).toEqual({C:'D',E:'B'});
    expect(next.easiest).toBe('medium');
    expect(assign(next,'E','F').state).toBe(next);
    expect(changeDifficulty(next,'hard',[])).toBe(next);
    expect(reset(next).guesses).toEqual({E:'B'});
  });
});
