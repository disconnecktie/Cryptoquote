import { describe, expect, it } from 'vitest';
import { POLISH_ALPHABET as pl, ENGLISH_ALPHABET as en, generateMapping, encrypt, isCorrectSolution } from '../../src/engine';
import { assign, candidate, newPlay, undo, redo, reset, changeDifficulty } from '../../src/puzzles/play';
import { keyboardRows, letterOccurrences, puzzleKeyAction, type PuzzleKey } from '../../src/puzzles/input';
import { nextBlankOccurrence } from '../../src/puzzles/experience';

const key=(value:string, overrides:Partial<PuzzleKey>={}):PuzzleKey=>({
  key:value,altKey:false,ctrlKey:false,metaKey:false,isComposing:false,getModifierState:()=>false,...overrides
});

describe('alphabet-aware input',()=>{
  it('covers every letter exactly once in each keyboard',()=>{
    for(const profile of [en,pl]){
      const keys=keyboardRows(profile).join('');
      expect(keys.length).toBe(profile.letters.length);
      expect([...keys].sort()).toEqual([...profile.letters].sort());
    }
    expect(keyboardRows()).toEqual(['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']);
  });
  it('recognizes canonical occurrences, keeping diacritics distinct',()=>{
    expect(letterOccurrences('L ł, z\u0307 ź! Ł',pl)).toEqual(['L','Ł','Ż','Ź','Ł']);
    expect(letterOccurrences('Ab é ſ K ł!')).toEqual(['A','B']);
  });
  it('handles normal and AltGraph Polish input without consuming unrelated shortcuts',()=>{
    for(const c of 'ĄĆĘŁŃÓŚŹŻ'){
      expect(puzzleKeyAction(key(c.toLowerCase()),pl)).toEqual({kind:'letter',letter:c});
      const altGr=key(c.toLowerCase(),{altKey:true,ctrlKey:true,getModifierState:m=>m==='AltGraph'});
      expect(puzzleKeyAction(altGr,pl)).toEqual({kind:'letter',letter:c});
      expect(puzzleKeyAction(altGr,en)).toBeUndefined();
    }
    expect(puzzleKeyAction(key('z\u0307'),pl)).toEqual({kind:'letter',letter:'Ż'});
    for(const c of ['q','v','x','é','ß','Dead','Process'])expect(puzzleKeyAction(key(c),pl)).toBeUndefined();
    expect(puzzleKeyAction(key('ł',{isComposing:true}),pl)).toBeUndefined();
    expect(puzzleKeyAction(key('ł',{ctrlKey:true,altKey:true}),pl)).toBeUndefined();
    expect(puzzleKeyAction(key('a',{ctrlKey:true}),pl)).toBeUndefined();
    expect(puzzleKeyAction(key('a',{metaKey:true}),pl)).toBeUndefined();
    expect(puzzleKeyAction(key('a',{altKey:true}),pl)).toBeUndefined();
    expect(puzzleKeyAction(key('a',{getModifierState:()=>true}),pl)).toBeUndefined();
    expect(puzzleKeyAction(key('Backspace',{altKey:true}),pl)).toBeUndefined();
    expect(puzzleKeyAction(key('ArrowLeft'),pl)).toEqual({kind:'move',direction:-1});
    expect(puzzleKeyAction(key('ArrowRight'),pl)).toEqual({kind:'move',direction:1});
    expect(puzzleKeyAction(key('Delete'),pl)).toEqual({kind:'clear'});
    expect(puzzleKeyAction(key('q'),en)).toEqual({kind:'letter',letter:'Q'});
  });
});

describe('Polish gameplay',()=>{
  it('preserves one-to-one constraints, locked hints and history',()=>{
    const initial=newPlay('hard',[]);
    const first=assign(initial,'Ł','Ż',pl).state;
    const second=assign(first,'L','Ź',pl).state;
    expect(second.guesses).toEqual({'Ł':'Ż',L:'Ź'});
    expect(assign(second,'Ą','Ż',pl).state).toBe(second);
    expect(assign(second,'Ą','Ą',pl).state).toBe(second);
    expect(assign(second,'Q','A',pl).state).toBe(second);
    expect(assign(second,'Ł','V',pl).state).toBe(second);
    expect(assign(initial,'Ł','Ż').state).toBe(initial);
    expect(undo(second)).toEqual({...first,future:[second.guesses]});
    expect(redo(undo(second)).guesses).toEqual(second.guesses);
    expect(assign(second,'Ł','',pl).state.guesses).toEqual({L:'Ź'});
    const reduced=changeDifficulty(second,'medium',[{encrypted:'Ę',plain:'Ż'}]);
    expect(reduced.guesses).toEqual({L:'Ź','Ę':'Ż'});
    expect(assign(reduced,'Ę','Ą',pl).state).toBe(reduced);
    expect(reset(reduced).guesses).toEqual({'Ę':'Ż'});
  });
  it('builds a normalized full candidate and checks it against the cipher',()=>{
    const plain='Zażółć gęślą jaźń! — 42';
    const mapping=generateMapping('polish-play',pl);
    const encoded=encrypt(plain,mapping,pl);
    const guesses=Object.fromEntries(Object.entries(mapping).map(([p,c])=>[c,p]));
    expect(candidate(encoded.normalize('NFD'),guesses,pl)).toBe(plain.toUpperCase());
    expect(isCorrectSolution(encoded,candidate(encoded,guesses,pl)!,mapping,pl)).toBe(true);
    expect(candidate('ŁL!',{'Ł':'Ż'},pl)).toBeNull();
    expect(candidate('Ł!',{'Ł':'Q'},pl)).toBeNull();
    expect(candidate('ŁL!',{'Ł':'Ż',L:'Ź'},pl)).toBe('ŻŹ!');
  });
  it('advances by actual occurrence, skips assigned and locked letters, and wraps',()=>{
    const letters=letterOccurrences('ŁAŁ ŻŹ',pl);
    expect(nextBlankOccurrence(letters,2,{'Ł':'B','Ż':'C'})).toBe(4);
    expect(nextBlankOccurrence(letters,4,{'Ł':'B','Ż':'C','Ź':'D'})).toBe(1);
    expect(nextBlankOccurrence(letters,4,{'Ł':'B',A:'E','Ż':'C','Ź':'D'})).toBeUndefined();
  });
});
