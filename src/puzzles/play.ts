import type { Difficulty, Substitution } from './daily';
import { ENGLISH_ALPHABET, normalizeText, foldLetter, type AlphabetProfile } from '../engine';
export type Guesses = Readonly<Record<string,string>>;
export interface PlayState {
  readonly guesses: Guesses;
  readonly past: readonly Guesses[];
  readonly future: readonly Guesses[];
  readonly difficulty: Difficulty;
  readonly easiest: Difficulty;
  readonly locked: readonly Substitution[];
}
const rank = {easy:0,medium:1,hard:2};
const letter = (s:string, profile:AlphabetProfile) => s.length===1 && profile.letters.includes(s);
export function newPlay(difficulty:Difficulty, locked:readonly Substitution[]):PlayState {
  return {guesses:Object.fromEntries(locked.map(h=>[h.encrypted,h.plain])),past:[],future:[],difficulty,easiest:difficulty,locked};
}
export type AssignmentError='invalid'|'locked'|'self'|'conflict';
/** Apply one encrypted-to-plain assignment; rejected or unchanged inputs preserve state identity. */
export function assign(state:PlayState, encrypted:string, plain:string, profile:AlphabetProfile=ENGLISH_ALPHABET): {state:PlayState; error:string; errorCode?:AssignmentError; conflict?:string} {
  if (!letter(encrypted,profile) || (plain!==''&&!letter(plain,profile))) return {state,errorCode:'invalid',error:profile.id==='en'?'Use letters A–Z.':'Use letters from the puzzle alphabet.'};
  if (state.locked.some(h=>h.encrypted===encrypted)) return {state,errorCode:'locked',error:'This letter is provided by the hint.'};
  if (encrypted===plain) return {state,errorCode:'self',error:'A letter cannot substitute for itself.'};
  const conflict=Object.keys(state.guesses).find(k=>k!==encrypted&&plain!==''&&state.guesses[k]===plain);
  if(conflict) return {state,errorCode:'conflict',conflict,error:plain+' is already assigned to '+conflict+'.'};
  if((state.guesses[encrypted]??'')===plain) return {state,error:''};
  const guesses={...state.guesses};
  if(plain) guesses[encrypted]=plain; else delete guesses[encrypted];
  return {state:{...state,guesses,past:[...state.past,state.guesses],future:[]},error:''};
}
export function undo(state:PlayState):PlayState {
  const previous=state.past.at(-1);
  return previous?{...state,guesses:previous,past:state.past.slice(0,-1),future:[state.guesses,...state.future]}:state;
}
export function redo(state:PlayState):PlayState {
  const next=state.future[0];
  return next?{...state,guesses:next,past:[...state.past,state.guesses],future:state.future.slice(1)}:state;
}
export function reset(state:PlayState):PlayState {
  return {...newPlay(state.difficulty,state.locked),easiest:state.easiest};
}
/** Keep guesses except assignments that conflict with a newly revealed hint. */
export function changeDifficulty(state:PlayState,difficulty:Difficulty,hints:readonly Substitution[]):PlayState {
  if(rank[difficulty]>=rank[state.difficulty]) return state;
  const guesses={...state.guesses};
  for(const h of hints){
    for(const k of Object.keys(guesses)) if(k!==h.encrypted&&guesses[k]===h.plain) delete guesses[k];
    guesses[h.encrypted]=h.plain;
  }
  // Drop old history because undo could otherwise remove or conflict with newly locked hints.
  return {...state,guesses,difficulty,easiest:rank[difficulty]<rank[state.easiest]?difficulty:state.easiest,locked:hints,past:[],future:[]};
}
/** Return null until every enciphered occurrence has a guess; retain punctuation for exact checking. */
export function candidate(ciphertext:string,guesses:Guesses,profile:AlphabetProfile=ENGLISH_ALPHABET):string|null {
  const output:string[]=[];
  for(const c of normalizeText(ciphertext,profile)){
    const symbol=foldLetter(c,profile);
    if(symbol===undefined){output.push(c);continue;}
    const guess=guesses[symbol];
    if(!guess||!letter(guess,profile))return null;
    output.push(guess);
  }
  return output.join('');
}
