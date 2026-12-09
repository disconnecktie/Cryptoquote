import {describe,it,expect} from 'vitest';
import {createPolishDailyResolver,polishDailySeed,createDailyPuzzle,type PolishDailyConfig} from '../../src/puzzles';
import {POLISH_ALPHABET as pl,dailySeed,generateDailyMapping,encrypt,foldLetter,invertMapping} from '../../src/engine';
import type {Quotation} from '../../src/data';
import {candidate,newPlay} from '../../src/puzzles/play';
import {freshSession,saveSession,loadSession,storageKey,type SavedSession} from '../../src/puzzles/storage';
import {readHistory,summarize} from '../../src/puzzles/statistics';

// Synthetic text only, not an editorial or publication catalog.
const record=(id:string,text:string):Quotation=>({id,text,author:'Test fixture',sourceTitle:'Test only',sourceLocation:'fixture',sourceUrl:'https://example.invalid/',publicationYear:1900,reuseBasis:'public-domain-us',reuseNote:'Synthetic test metadata, not a provenance claim'});
const catalog=[record('a','Zażółć gęślą jaźń!'),record('b','Łódź, źródło i ścieżka.'),record('c','„Myślę”, mówi człowiek — 42.')];
const config:PolishDailyConfig={epoch:'2027-01-01',datasetVersion:'test-data-v1',scheduleVersion:'test-schedule-v1',keywordPoolVersion:'test-keywords-v1',catalog,schedule:['b','a','c'],keywords:['ŻÓŁĆ','SZYFR','MYŚL'],patterns:['Testowy wzorzec.']};
const resolve=createPolishDailyResolver(config);

describe('Polish daily resolver',()=>{
 it('uses independent seeds and stable versioned puzzle IDs',()=>{
   const date='2027-01-01';
   expect(polishDailySeed(date,'b')).toBe('["cryptoquote-cipher-v1","pl","2027-01-01","b"]');
   expect(polishDailySeed(date,'b')).not.toBe(dailySeed(date,'b'));
   expect(()=>polishDailySeed('2027-02-29','b')).toThrow(RangeError);
   expect(()=>polishDailySeed(date,' ')).toThrow(TypeError);
   const daily=resolve(date);
   expect(daily.puzzle.id).toBe('pl:test-schedule-v1:test-data-v1:test-keywords-v1:b:'+date);
   expect(daily.puzzle.id).not.toBe(createDailyPuzzle(date).puzzle.id);
   expect(daily.puzzle).toEqual(resolve(date).puzzle);
   expect(daily.puzzle.ciphertext).toBe(encrypt(catalog[1]!.text,generateDailyMapping(polishDailySeed(date,'b'),config.keywords,pl),pl));
   expect(Object.keys(daily.puzzle).sort()).toEqual(['ciphertext','date','id']);
 });
 it('follows the explicit schedule, wraps in both directions, and ignores catalog input order',()=>{
   const dates=['2026-12-31','2027-01-01','2027-01-02','2027-01-03','2027-01-04'];
   expect(dates.map(d=>resolve(d).reveal().text)).toEqual([catalog[2]!.text,catalog[1]!.text,catalog[0]!.text,catalog[2]!.text,catalog[1]!.text]);
   const reordered=createPolishDailyResolver({...config,catalog:[...catalog].reverse()});
   for(const date of dates)expect(reordered(date).puzzle).toEqual(resolve(date).puzzle);
 });
 it('uses a single cipher across difficulty modes and provides only configured assistance',()=>{
   const daily=resolve('2027-01-02');
   const easy=daily.assistance('easy'),medium=daily.assistance('medium');
   expect(daily.assistance('hard')).toEqual({preSolved:[],frequency:[],patterns:[]});
   expect(medium).toEqual({preSolved:easy.preSolved,frequency:[],patterns:[]});
   expect(easy.preSolved).toHaveLength(1);
   expect(easy.patterns).toEqual(config.patterns);
   const letters=[...daily.puzzle.ciphertext].map(c=>foldLetter(c,pl)).filter(c=>c!==undefined);
   expect(easy.frequency.reduce((n,f)=>n+f.count,0)).toBe(letters.length);
   for(const f of easy.frequency)expect(f.count).toBe(letters.filter(c=>c===f.letter).length);
   const hint=easy.preSolved[0]!;
   const mapping=generateDailyMapping(polishDailySeed('2027-01-02','a'),config.keywords,pl);
   expect(mapping[hint.plain]).toBe(hint.encrypted);
   expect(()=>daily.assistance('invalid' as 'hard')).toThrow(TypeError);
 });
 it('preserves punctuation and diacritics and validates normalized full solutions',()=>{
   const daily=resolve('2027-01-01');
   const plain=daily.reveal().text;
   expect(daily.check(plain.toUpperCase().normalize('NFD')).solved).toBe(true);
   expect(daily.check(plain.replace('Ł','L')).solved).toBe(false);
   expect(daily.check(plain.replace(',','')).solved).toBe(false);
   expect(daily.check('').solved).toBe(false);
   const normalized=createPolishDailyResolver({...config,catalog:[...catalog.map(q=>({...q,text:q.text.normalize('NFD')}))]});
   expect(normalized('2027-01-01').puzzle).toEqual(daily.puzzle);
 });
 it('rejects invalid configurations before resolving a puzzle',()=>{
   for(const schedule of [[],['a','b'],['a','b','b'],['a','b','missing']]){
     expect(()=>createPolishDailyResolver({...config,schedule})).toThrow(RangeError);
   }
   expect(()=>createPolishDailyResolver({...config,catalog:[catalog[0]!,catalog[0]!,catalog[2]!]})).toThrow(RangeError);
   for(const text of ['Q','V','X','café','123','A\u0308','A😀']){
     expect(()=>createPolishDailyResolver({...config,catalog:[record('a',text),catalog[1]!,catalog[2]!]})).toThrow(RangeError);
   }
   expect(()=>createPolishDailyResolver({...config,epoch:'2027-02-29'})).toThrow(RangeError);
   expect(()=>createPolishDailyResolver({...config,datasetVersion:'bad:version'})).toThrow(TypeError);
   expect(()=>createPolishDailyResolver({...config,keywords:[]})).toThrow(RangeError);
   expect(()=>createPolishDailyResolver({...config,keywords:['Q']})).toThrow(TypeError);
 });
 it('snapshots inputs and versions the puzzle identity',()=>{
   const schedule=[...config.schedule],keywords=[...config.keywords],patterns=[...config.patterns];
   const copy=catalog.map(q=>({...q}));
   const resolver=createPolishDailyResolver({...config,catalog:copy,schedule,keywords,patterns});
   const before=resolver('2027-01-01');
   schedule.reverse();keywords.reverse();patterns.push('changed');copy[1]!.text='changed';
   const after=resolver('2027-01-01');
   expect(after.puzzle).toEqual(before.puzzle);
   expect(after.reveal()).toEqual(before.reveal());
   expect(after.assistance('easy')).toEqual(before.assistance('easy'));
   expect(createPolishDailyResolver({...config,datasetVersion:'test-data-v2'})('2027-01-01').puzzle.id).not.toBe(before.puzzle.id);
 });
 it('integrates with real gameplay, storage and language-scoped history',()=>{
   const date='2027-01-01',daily=resolve(date);
   const guesses=invertMapping(generateDailyMapping(polishDailySeed(date,'b'),config.keywords,pl),pl);
   expect(daily.check(candidate(daily.puzzle.ciphertext,guesses,pl)!).solved).toBe(true);
   const state:SavedSession={...freshSession(daily,pl),started:true,status:'solved',elapsedMs:5000,play:{...newPlay('hard',[]),guesses}};
   const map=new Map<string,string>();
   const storage={get length(){return map.size;},key:(i:number)=>[...map.keys()][i]??null,getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v);}};
   expect(saveSession(daily,storage,state,pl)).toBe(true);
   expect(loadSession(daily,storage,pl).session).toEqual(state);
   expect(storageKey(daily,pl)).toContain('cryptoquote:daily:pl:v1:');
   expect(readHistory(storage,date)).toEqual([]);
   expect(summarize(readHistory(storage,date,pl,resolve),date,undefined,pl)).toMatchObject({solved:1,current:1,best:5000});
 });
});
