import {createDailyPuzzle} from './daily';
import type {Difficulty,DailyPuzzle} from './daily';
import { ENGLISH_ALPHABET, type AlphabetProfile } from '../engine';
import {decodeSession,storagePrefix,storageKey} from './storage';
import type {SavedSession} from './storage';
export const DIFFICULTIES:readonly Difficulty[]=['easy','medium','hard'];
const day=86400000;
const dayNumber=(date:string)=>Date.parse(date+'T00:00:00Z')/day;
export function formatTime(ms:number):string{
 const seconds=Math.floor(ms/1000);
 const m=Math.floor(seconds/60),s=seconds%60;
 return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
}
export interface Summary {started:number;solved:number;rate:number;current:number;longest:number;best:number|null;average:number|null;hintCount:number;averageHints:number|null;}
export function readHistory(storage:Pick<Storage,'length'|'key'|'getItem'>,today:string,profile:AlphabetProfile=ENGLISH_ALPHABET,puzzleForDate?:(date:string)=>DailyPuzzle):SavedSession[]{
 if(profile.id==='pl'&&!puzzleForDate)throw new TypeError('Polish history requires a Polish daily puzzle resolver');
 const resolve=puzzleForDate??createDailyPuzzle;
 const prefix=storagePrefix(profile);
 const records:SavedSession[]=[];
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i);
  if(!key?.startsWith(prefix))continue;
  const date=key.slice(-10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>today)continue;
  try{
   // Reconstruct the exact historical puzzle before counting any stored record.
   const daily=resolve(date);
   if(key!==storageKey(daily,profile))continue;
   const raw=storage.getItem(key);
   const record=raw===null?null:decodeSession(raw,daily,profile);
   if(record?.started)records.push(record);
  }catch{/* Ignore unrelated or invalid records. */}
 }
 return records;
}
export function summarize(records:readonly SavedSession[],today:string,difficulty?:Difficulty,profile:AlphabetProfile=ENGLISH_ALPHABET):Summary{
 // One result per UTC date. Live record appended last supersedes saved copy.
 const unique=new Map<string,SavedSession>();
 for(const r of records)if((r.language??'en')===profile.id&&r.started&&r.date<=today)unique.set(r.date,r);
 const relevant=[...unique.values()].filter(r=>!difficulty||r.play.easiest===difficulty);
 const solved=relevant.filter(r=>r.status==='solved');
 const dates=solved.map(r=>dayNumber(r.date)).sort((a,b)=>a-b);
 let longest=0,run=0,prev=-Infinity;
 for(const d of dates){run=d===prev+1?run+1:1;longest=Math.max(longest,run);prev=d;}
 const todayNumber=dayNumber(today);
 const current=prev===todayNumber||prev===todayNumber-1?run:0;
 // Phase 1 completions have zero time; exclude unknown durations from timing metrics.
 const times=solved.map(r=>r.elapsedMs).filter(ms=>ms>0);
 const easySolved=solved.filter(r=>r.play.easiest==='easy');
 const hintCount=relevant.reduce((sum,r)=>sum+(r.hintCount??0),0);
 const averageHints=easySolved.length?easySolved.reduce((sum,r)=>sum+(r.hintCount??0),0)/easySolved.length:null;
 return {hintCount,averageHints,started:relevant.length,solved:solved.length,rate:relevant.length?Math.round(solved.length/relevant.length*100):0,current,longest,best:times.length?Math.min(...times):null,average:times.length?Math.round(times.reduce((a,b)=>a+b,0)/times.length):null};
}
