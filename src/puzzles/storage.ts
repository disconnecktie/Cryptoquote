import type {DailyPuzzle,Difficulty,Substitution} from './daily';
import {candidate,newPlay} from './play';
import { ENGLISH_ALPHABET, type AlphabetProfile } from '../engine';
import { letterOccurrences } from './input';
import type {Guesses,PlayState} from './play';

export const STORAGE_PREFIX='cryptoquote:daily:v1:';
export const POLISH_STORAGE_PREFIX='cryptoquote:daily:pl:v1:';
export const storagePrefix=(profile:AlphabetProfile=ENGLISH_ALPHABET)=>profile.id==='pl'?POLISH_STORAGE_PREFIX:STORAGE_PREFIX;
export const HISTORY_LIMIT=200;
export interface SavedSession {
 readonly version:1;
 /** Absent on legacy English records; required on Polish records. */
 readonly language?:'en'|'pl';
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
export const storageKey=(daily:DailyPuzzle,profile:AlphabetProfile=ENGLISH_ALPHABET)=>storagePrefix(profile)+daily.puzzle.id;
const isObject=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const isDifficulty=(v:unknown):v is Difficulty=>v==='easy'||v==='medium'||v==='hard';
const isLetter=(v:unknown,profile:AlphabetProfile):v is string=>typeof v==='string'&&v.length===1&&profile.letters.includes(v);
function validHintId(id:unknown,profile:AlphabetProfile):id is string {
 if(typeof id!=='string')return false;
 const parts=id.split(':');
 if(parts[0]==='wrong')return parts.length===3&&isLetter(parts[1],profile)&&isLetter(parts[2],profile);
 if(parts[0]==='frequency')return parts.length===2&&isLetter(parts[1],profile);
 return /^(?:single|contraction|double|pattern|partial):\d+$/.test(id);
}
export function freshSession(daily:DailyPuzzle,profile:AlphabetProfile=ENGLISH_ALPHABET):SavedSession {
 return {version:1,...(profile.id==='pl'?{language:'pl' as const}:{}),puzzleId:daily.puzzle.id,date:daily.puzzle.date,started:false,play:newPlay('hard',[]),selected:'',status:'ready',elapsedMs:0};
}
// Stored guesses and every history snapshot must obey the same substitution and locked-hint rules.
function parseGuesses(v:unknown,hints:readonly Substitution[],profile:AlphabetProfile):Guesses|null {
 if(!isObject(v))return null;
 const entries=Object.entries(v);
 if(entries.length>profile.letters.length)return null;
 const guesses:Record<string,string>={};
 const used=new Set<string>();
 for(const [k,p] of entries){
  if(!isLetter(k,profile)||!isLetter(p,profile)||k===p||used.has(p))return null;
  guesses[k]=p;
  used.add(p);
 }
 if(hints.some(h=>guesses[h.encrypted]!==h.plain))return null;
 return guesses;
}
function parseHistory(v:unknown,hints:readonly Substitution[],profile:AlphabetProfile):Guesses[]|null {
 if(!Array.isArray(v)||v.length>HISTORY_LIMIT)return null;
 const history=v.map(x=>parseGuesses(x,hints,profile));
 return history.some(x=>x===null)?null:history as Guesses[];
}
export function decodeSession(raw:string,daily:DailyPuzzle,profile:AlphabetProfile=ENGLISH_ALPHABET):SavedSession|null {
 try {
  const v:unknown=JSON.parse(raw);
  if(!isObject(v)||v.version!==1||v.puzzleId!==daily.puzzle.id||v.date!==daily.puzzle.date||typeof v.started!=='boolean'||!isObject(v.play))return null;
  if((profile.id==='pl'&&v.language!=='pl')||(profile.id==='en'&&v.language!==undefined&&v.language!=='en'))return null;
  const p=v.play;
  if(!isDifficulty(p.difficulty)||p.easiest!==p.difficulty||!(v.selected===''||isLetter(v.selected,profile)))return null;
  if(typeof v.elapsedMs!=='number'||!Number.isSafeInteger(v.elapsedMs)||v.elapsedMs<0)return null;
  // Reconstruct assistance from the resolver rather than trusting serialized locked letters.
  const hints=v.started?daily.assistance(p.difficulty).preSolved:[];
  const guesses=parseGuesses(p.guesses,hints,profile),past=parseHistory(p.past,hints,profile),future=parseHistory(p.future,hints,profile);
  if(!guesses||!past||!future)return null;
  if(!v.started&&(Object.keys(guesses).length||past.length||future.length||v.selected!==''||v.elapsedMs!==0))return null;
  const answer=candidate(daily.puzzle.ciphertext,guesses,profile);
  const solved=v.started&&answer!==null&&daily.check(answer).solved;
  // Recompute solved status; a reveal is terminal but never a credited solve.
  const status=!v.started?'ready':solved?'solved':v.status==='revealed'?'revealed':'in_progress';
  if(v.status!==status)return null;
  const validCounter=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0;
  const hintCount=v.started&&p.difficulty==='easy'&&validCounter(v.hintCount)?v.hintCount:0;
  const hintAvailableAt=hintCount>0&&validCounter(v.hintAvailableAt)?v.hintAvailableAt:0;
  const occurrences=letterOccurrences(daily.puzzle.ciphertext,profile);
  // Older records lack an occurrence index; discard mismatched indices without losing valid guesses.
  const selectedIndex=typeof v.selectedIndex==='number'&&Number.isInteger(v.selectedIndex)&&v.selectedIndex>=0&&occurrences[v.selectedIndex]===v.selected?v.selectedIndex:undefined;
  const hintSeen=hintCount>0&&Array.isArray(v.hintSeen)?[...new Set(v.hintSeen.filter((id:unknown):id is string=>validHintId(id,profile)))].slice(-512):[];
  return {version:1,...(profile.id==='pl'?{language:'pl' as const}:{}),puzzleId:daily.puzzle.id,date:daily.puzzle.date,started:v.started,selected:v.selected,...(selectedIndex!==undefined?{selectedIndex}:{}),status,elapsedMs:v.elapsedMs,...(hintCount>0?{hintCount,hintAvailableAt}:{}),...(hintSeen.length?{hintSeen}:{}),play:{difficulty:p.difficulty,easiest:p.difficulty,guesses,past,future,locked:hints}};
 } catch {return null;}
}
export function loadSession(daily:DailyPuzzle,storage:StoragePort,profile:AlphabetProfile=ENGLISH_ALPHABET):LoadResult {
 try {
  const raw=storage.getItem(storageKey(daily,profile));
  if(raw===null)return {session:freshSession(daily,profile),warning:''};
  const session=decodeSession(raw,daily,profile);
  return session?{session,warning:''}:{session:freshSession(daily,profile),warning:'Saved puzzle data could not be restored. A fresh puzzle was opened.'};
 } catch {return {session:freshSession(daily,profile),warning:'Local storage is unavailable. Progress may not survive a reload.'};}
}
export function saveSession(daily:DailyPuzzle,storage:StoragePort,session:SavedSession,profile:AlphabetProfile=ENGLISH_ALPHABET):boolean {
 try {
  if(session.puzzleId!==daily.puzzle.id||session.date!==daily.puzzle.date||(session.language??'en')!==profile.id)return false;
  // Keep the closest undo/redo snapshots; their arrays have opposite chronological orientations.
  const snapshot={...session,play:{...session.play,past:session.play.past.slice(-HISTORY_LIMIT),future:session.play.future.slice(0,HISTORY_LIMIT)}};
  storage.setItem(storageKey(daily,profile),JSON.stringify(snapshot));return true;
 } catch {return false;}
}
