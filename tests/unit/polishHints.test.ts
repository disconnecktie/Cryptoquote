import {describe,it,expect} from 'vitest';
import {polishContextualHints,nextPolishContextHint,POLISH_PATTERNS} from '../../src/puzzles/polishHints';
import {POLISH_ALPHABET as pl,generateMapping,encrypt} from '../../src/engine';

describe('Polish assistance',()=>{
 it('supplies Polish single-letter examples and structural patterns, not English contractions',()=>{
  const hints=polishContextualHints("Ł ĄŻŻ Ó'Ń ĘŚĘ","W ABB C'D EFE",{});
  expect(hints.map(h=>h.kind)).toEqual(expect.arrayContaining(['single','double','pattern','frequency']));
  expect(hints.some(h=>h.kind==='contraction')).toBe(false);
  expect(hints.find(h=>h.kind==='single')?.message).toContain('A, I, O, U, W i Z');
  expect(POLISH_PATTERNS.join(' ')).toContain('sz, cz, rz');
 });
 it('prioritizes wrong guesses without returning the correct substitution',()=>{
  const guesses=Object.freeze({'Ł':'Ż'});
  const hint=nextPolishContextHint('Ł ĄŻŻ','W ABB',guesses,[]);
  expect(hint.kind).toBe('reconsider');
  expect(hint.id).toBe('wrong:Ł:Ż');
  expect(hint.letters).toEqual(['Ł']);
  expect(hint.message).not.toContain('W');
  expect(guesses).toEqual({'Ł':'Ż'});
 });
 it('prioritizes partially solved words and omits assigned letters and incorrect words',()=>{
  const hints=polishContextualHints('ĄŻŻ ŁÓ','ABB CD',{'Ą':'A'});
  expect(hints[0]?.kind).toBe('partial');
  expect(hints[0]?.letters).toEqual(['Ż']);
  expect(hints.filter(h=>h.kind!=='reconsider').every(h=>!h.letters.includes('Ą'))).toBe(true);
  expect(polishContextualHints('ĄŻŻ','ABB',{'Ą':'C'}).some(h=>h.wordIndex!==undefined)).toBe(false);
 });
 it('normalizes equivalent Unicode forms and distinguishes diacritics',()=>{
  const a=polishContextualHints('Ż Ź Ł L','A B C D',{});
  const b=polishContextualHints('Ż Ź Ł L'.normalize('NFD'),'A B C D',{});
  expect(a).toEqual(b);
  expect(a.filter(h=>h.kind==='frequency').map(h=>h.letters[0])).toEqual(['L','Ł','Ź','Ż']);
 });
 it('does not treat punctuation-separated or resolved letters as adjacent doubles',()=>{
  expect(polishContextualHints('Ż-Ż','A-A',{}).some(h=>h.kind==='double')).toBe(false);
  expect(polishContextualHints('ŻŻĄ','AAB',{'Ż':'A'}).some(h=>h.kind==='double')).toBe(false);
 });
 it('cycles deterministic useful clues before returning a fallback',()=>{
  const args=['Ł ĄŻŻ','W ABB',{}] as const;
  const hints=polishContextualHints(...args),seen:string[]=[];
  for(const expected of hints){
   const hint=nextPolishContextHint(...args,seen);
   expect(hint).toEqual(expected);seen.push(hint.id);
  }
  expect(nextPolishContextHint(...args,seen).kind).toBe('fallback');
  expect(nextPolishContextHint('Ł','W',{'Ł':'W'},[]).kind).toBe('fallback');
 });
 it('works on encrypted Polish text without mutating guesses or revealing solution letters',()=>{
  const plain='Zażółć gęślą jaźń! Łódź, źródło i ścieżka.';
  for(let i=0;i<100;i++){
   const mapping=generateMapping('coach-'+i,pl);
   const cipher=encrypt(plain,mapping,pl);
   const guesses=Object.freeze({[mapping['Ł']!]:'Ł'});
   const before=JSON.stringify(guesses);
   const hints=polishContextualHints(cipher,plain,guesses);
   expect(hints.length).toBeGreaterThan(0);
   expect(hints.every(h=>h.kind!=='reconsider'&&h.letters.every(c=>pl.letters.includes(c)&&!(c in guesses)))).toBe(true);
   expect(JSON.stringify(guesses)).toBe(before);
  }
 });
});
