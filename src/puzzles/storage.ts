import type {DailyPuzzle,Difficulty,Substitution} from './daily';
import {candidate,newPlay} from './play';
import type {Guesses,PlayState} from './play';

export const STORAGE_PREFIX='cryptoquote:daily:v1:';
export const HISTORY_LIMIT=200;
export interface SavedSession {
 readonly version:1;
 readonly puzzleId:string;
 readonly date:string;
 readonly started:boolean;
 readonly play:PlayState;
 readonly selected:string;
 readonly selectedIndex?:number;
 readonly status:'ready'|'in_progress'|'solved'|'revealed';
 readonly elapsedMs:number;
 /** Optional for compatibility with sessions written before v1.1.0. */
 readonly hintCount?:number;
 readonly hintAvailableAt?:number;
 readonly hintSeen?:readonly string[];
}
export type StoragePort=Pick<Storage,'getItem'|'setItem'>;
export type LoadResult={session:SavedSession;warning:string};
export const storageKey=(daily:DailyPuzzle)=>STORAGE_PREFIX+daily.puzzle.id;
const isObject=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const isDifficulty=(v:unknown):v is Difficulty=>v==='easy'||v==='medium'||v==='hard';
const isLetter=(v:unknown):v is string=>typeof v==='string'&&/^[A-Z]$/.test(v);
export function freshSession(daily:DailyPuzzle):SavedSession {
 return {version:1,puzzleId:daily.puzzle.id,date:daily.puzzle.date,started:false,play:newPlay('hard',[]),selected:'',status:'ready',elapsedMs:0};
}
function parseGuesses(v:unknown,hints:readonly Substitution[]):Guesses|null {
 if(!isObject(v))return null;
 const entries=Object.entries(v);
 if(entries.length>26)return null;
 const guesses:Record<string,string>={};
 const used=new Set<string>();
 for(const [k,p] of entries){
  if(!isLetter(k)||!isLetter(p)||k===p||used.has(p))return null;
  guesses[k]=p;
  used.add(p);
 }
 if(hints.some(h=>guesses[h.encrypted]!==h.plain))return null;
 return guesses;
}
function parseHistory(v:unknown,hints:readonly Substitution[]):Guesses[]|null {
 if(!Array.isArray(v)||v.length>HISTORY_LIMIT)return null;
 const history=v.map(x=>parseGuesses(x,hints));
 return history.some(x=>x===null)?null:history as Guesses[];
}
export function decodeSession(raw:string,daily:DailyPuzzle):SavedSession|null {
 try {
  const v:unknown=JSON.parse(raw);
  if(!isObject(v)||v.version!==1||v.puzzleId!==daily.puzzle.id||v.date!==daily.puzzle.date||typeof v.started!=='boolean'||!isObject(v.play))return null;
  const p=v.play;
  if(!isDifficulty(p.difficulty)||p.easiest!==p.difficulty||!(v.selected===''||isLetter(v.selected)))return null;
  if(typeof v.elapsedMs!=='number'||!Number.isSafeInteger(v.elapsedMs)||v.elapsedMs<0)return null;
  const hints=v.started?daily.assistance(p.difficulty).preSolved:[];
  const guesses=parseGuesses(p.guesses,hints),past=parseHistory(p.past,hints),future=parseHistory(p.future,hints);
  if(!guesses||!past||!future)return null;
  if(!v.started&&(Object.keys(guesses).length||past.length||future.length||v.selected!==''||v.elapsedMs!==0))return null;
  const answer=candidate(daily.puzzle.ciphertext,guesses);
  const solved=v.started&&answer!==null&&daily.check(answer).solved;
  const status=!v.started?'ready':solved?'solved':v.status==='revealed'?'revealed':'in_progress';
  if(v.status!==status)return null;
  const validCounter=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0;
  const hintCount=v.started&&p.difficulty==='easy'&&validCounter(v.hintCount)?v.hintCount:0;
  const hintAvailableAt=hintCount>0&&validCounter(v.hintAvailableAt)?v.hintAvailableAt:0;
  const occurrences=daily.puzzle.ciphertext.match(/[A-Za-z]/g)?.map(c=>c.toUpperCase())??[];
  const selectedIndex=typeof v.selectedIndex==='number'&&Number.isInteger(v.selectedIndex)&&v.selectedIndex>=0&&occurrences[v.selectedIndex]===v.selected?v.selectedIndex:undefined;
  const hintSeen=hintCount>0&&Array.isArray(v.hintSeen)?[...new Set(v.hintSeen.filter((id:unknown):id is string=>typeof id==='string'&&/^(?:wrong:[A-Z]:[A-Z]|frequency:[A-Z]|(?:single|contraction|double|pattern|partial):\d+)$/.test(id)))].slice(-512):[];
  return {version:1,puzzleId:daily.puzzle.id,date:daily.puzzle.date,started:v.started,selected:v.selected,...(selectedIndex!==undefined?{selectedIndex}:{}),status,elapsedMs:v.elapsedMs,...(hintCount>0?{hintCount,hintAvailableAt}:{}),...(hintSeen.length?{hintSeen}:{}),play:{difficulty:p.difficulty,easiest:p.difficulty,guesses,past,future,locked:hints}};
 } catch {return null;}
}
export function loadSession(daily:DailyPuzzle,storage:StoragePort):LoadResult {
 try {
  const raw=storage.getItem(storageKey(daily));
  if(raw===null)return {session:freshSession(daily),warning:''};
  const session=decodeSession(raw,daily);
  return session?{session,warning:''}:{session:freshSession(daily),warning:'Saved puzzle data could not be restored. A fresh puzzle was opened.'};
 } catch {return {session:freshSession(daily),warning:'Local storage is unavailable. Progress may not survive a reload.'};}
}
export function saveSession(daily:DailyPuzzle,storage:StoragePort,session:SavedSession):boolean {
 try {
  const snapshot={...session,play:{...session.play,past:session.play.past.slice(-HISTORY_LIMIT),future:session.play.future.slice(0,HISTORY_LIMIT)}};
  storage.setItem(storageKey(daily),JSON.stringify(snapshot));return true;
 } catch {return false;}
}
