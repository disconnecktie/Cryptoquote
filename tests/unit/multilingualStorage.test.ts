import { describe, expect, it } from 'vitest';
import { POLISH_ALPHABET as pl, generateMapping, encrypt, isCorrectSolution, invertMapping } from '../../src/engine';
import { createDailyPuzzle, type DailyPuzzle } from '../../src/puzzles/daily';
import { freshSession, saveSession, loadSession, decodeSession, storageKey, type SavedSession } from '../../src/puzzles/storage';
import { newPlay, assign, undo } from '../../src/puzzles/play';
import { readHistory, summarize } from '../../src/puzzles/statistics';

const today='2027-01-02';
const plain='Zażółć gęślą jaźń! Ł L';
function polishFixture(date:string):DailyPuzzle {
  const mapping=generateMapping('test-only-pl:'+date,pl);
  const ciphertext=encrypt(plain,mapping,pl);
  const attribution={author:'Test fixture',sourceTitle:'Test only',sourceUrl:'https://example.invalid/',sourceLocation:'fixture'};
  const hint={encrypted:mapping['Z']!,plain:'Z'};
  return {
    puzzle:{id:'pl:test-only:'+date,date,ciphertext},
    assistance(level){return {preSolved:level==='hard'?[]:[hint],frequency:[],patterns:[]};},
    reveal(){return {text:plain,attribution};},
    check(text){return isCorrectSolution(ciphertext,text,mapping,pl)?{solved:true,attribution}:{solved:false};}
  };
}
function memory(){
  const data=new Map<string,string>();
  return {get length(){return data.size;},key:(i:number)=>[...data.keys()][i]??null,
    getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};
}
function solvedEnglish(date:string):SavedSession {
  const daily=createDailyPuzzle(date);
  const text=daily.reveal().text;
  const guesses:Record<string,string>={};
  const cipher=daily.puzzle.ciphertext.toUpperCase();
  for(let i=0;i<cipher.length;i++){const c=cipher[i]!;if(/^[A-Z]$/.test(c))guesses[c]=text[i]!.toUpperCase();}
  return {...freshSession(daily),started:true,status:'solved',elapsedMs:1000,
    play:{...newPlay('hard',[]),guesses}};
}
function solvedPolish(date:string,ms:number,count:number):SavedSession {
  const daily=polishFixture(date);
  const mapping=generateMapping('test-only-pl:'+date,pl);
  return {...freshSession(daily,pl),started:true,status:'solved',elapsedMs:ms,hintCount:count,hintAvailableAt:123456,
    play:{...newPlay('easy',daily.assistance('easy').preSolved),guesses:invertMapping(mapping,pl)}};
}

describe('language-aware storage',()=>{
 it('keeps the legacy English key and payload unchanged',()=>{
   const daily=createDailyPuzzle(today);
   const store=memory();
   const legacy=solvedEnglish(today);
   const key='cryptoquote:daily:v1:'+daily.puzzle.id;
   const raw=JSON.stringify(legacy);
   store.setItem(key,raw);
   expect(storageKey(daily)).toBe(key);
   expect(loadSession(daily,store).session).toEqual(legacy);
   expect(store.getItem(key)).toBe(raw);
   expect(saveSession(daily,store,legacy)).toBe(true);
   expect(store.getItem(key)).toBe(raw);
 });
 it('restores Polish guesses, undo/redo, selected occurrence and hint metadata',()=>{
   const daily=polishFixture(today);
   const hints=daily.assistance('easy').preSolved;
   const encrypted=[...'ŁŻĄĘ'].find(c=>c!==hints[0]!.encrypted)!;
   const target=[...'ŹŃÓŚ'].find(c=>c!==encrypted&&c!==hints[0]!.plain)!;
   const initial=newPlay('easy',hints);
   const play=undo(assign(initial,encrypted,target,pl).state);
   const letters=[...daily.puzzle.ciphertext.toUpperCase()].filter(c=>pl.letters.includes(c));
   const selectedIndex=letters.length-1;
   const session:SavedSession={...freshSession(daily,pl),started:true,status:'in_progress',play,
     selected:letters[selectedIndex]!,selectedIndex,elapsedMs:4500,hintCount:3,hintAvailableAt:123456,
     hintSeen:['wrong:Ł:Ź','frequency:Ż','partial:2']};
   const store=memory();
   expect(saveSession(daily,store,session,pl)).toBe(true);
   expect(loadSession(daily,store,pl).session).toEqual(session);
   expect(decodeSession(JSON.stringify({...session,selectedIndex:999}),daily,pl)?.selectedIndex).toBeUndefined();
   expect(decodeSession(JSON.stringify({...session,hintSeen:['wrong:Ł:Ź','wrong:Q:Z','frequency:Ż','frequency:V','partial:2','partial:2']}),daily,pl)?.hintSeen)
      .toEqual(['wrong:Ł:Ź','frequency:Ż','partial:2']);
 });
 it('rejects wrong-language payloads and writes, even for identical puzzle IDs',()=>{
   const daily=polishFixture(today);
   const store=memory();
   const en=freshSession(daily);
   const polish=freshSession(daily,pl);
   expect(storageKey(daily,pl)).not.toBe(storageKey(daily));
   expect(saveSession(daily,store,en,pl)).toBe(false);
   expect(saveSession(daily,store,polish)).toBe(false);
   expect(decodeSession(JSON.stringify(en),daily,pl)).toBeNull();
   expect(decodeSession(JSON.stringify(polish),daily)).toBeNull();
   expect(saveSession(daily,store,en)).toBe(true);
   expect(saveSession(daily,store,polish,pl)).toBe(true);
   expect(loadSession(daily,store).session).toEqual(en);
   expect(loadSession(daily,store,pl).session).toEqual(polish);
 });
 it('rejects unsupported Polish symbols, duplicate targets and self assignments in history',()=>{
   const daily=polishFixture(today);
   const state={...freshSession(daily,pl),started:true,status:'in_progress' as const};
   for(const guesses of [{Q:'A'},{A:'V'},{'Ł':'Ł'},{'Ł':'Ź','L':'Ź'}]){
     expect(decodeSession(JSON.stringify({...state,play:{...state.play,guesses}}),daily,pl)).toBeNull();
     expect(decodeSession(JSON.stringify({...state,play:{...state.play,past:[guesses]}}),daily,pl)).toBeNull();
   }
 });
 it('accepts a complete 32-letter mapping and restores a solved Polish record',()=>{
   const daily=polishFixture(today);
   const session=solvedPolish(today,4000,2);
   expect(Object.keys(session.play.guesses)).toHaveLength(32);
   expect(decodeSession(JSON.stringify(session),daily,pl)).toEqual(session);
 });
 it('isolates same-date histories, times, streaks and assistance statistics',()=>{
   const store=memory();
   for(const date of ['2027-01-01',today]){
     expect(saveSession(createDailyPuzzle(date),store,solvedEnglish(date))).toBe(true);
     expect(saveSession(polishFixture(date),store,solvedPolish(date,4000,3),pl)).toBe(true);
   }
   const en=readHistory(store,today);
   const polish=readHistory(store,today,pl,polishFixture);
   expect(en).toHaveLength(2);
   expect(polish).toHaveLength(2);
   expect(polish.every(r=>r.language==='pl')).toBe(true);
   const mixed=[...en,...polish];
   expect(summarize(mixed,today)).toMatchObject({solved:2,current:2,best:1000,average:1000,hintCount:0});
   expect(summarize(mixed,today,undefined,pl)).toMatchObject({solved:2,current:2,best:4000,average:4000,hintCount:6,averageHints:3});
   expect(summarize(mixed,today,'hard',pl).solved).toBe(0);
   expect(()=>readHistory(store,today,pl)).toThrow(TypeError);
 });
});
