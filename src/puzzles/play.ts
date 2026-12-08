import type { Difficulty, Substitution } from './daily';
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
const letter = (s:string) => /^[A-Z]$/.test(s);
export function newPlay(difficulty:Difficulty, locked:readonly Substitution[]):PlayState {
  return {guesses:Object.fromEntries(locked.map(h=>[h.encrypted,h.plain])),past:[],future:[],difficulty,easiest:difficulty,locked};
}
export function assign(state:PlayState, encrypted:string, plain:string): {state:PlayState; error:string} {
  if (!letter(encrypted) || (plain!==''&&!letter(plain))) return {state,error:'Use letters A–Z.'};
  if (state.locked.some(h=>h.encrypted===encrypted)) return {state,error:'This letter is provided by the hint.'};
  if (encrypted===plain) return {state,error:'A letter cannot substitute for itself.'};
  const conflict=Object.keys(state.guesses).find(k=>k!==encrypted&&plain!==''&&state.guesses[k]===plain);
  if(conflict) return {state,error:plain+' is already assigned to '+conflict+'.'};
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
  return {...state,guesses,difficulty,easiest:rank[difficulty]<rank[state.easiest]?difficulty:state.easiest,locked:hints,past:[],future:[]};
}
export function candidate(ciphertext:string,guesses:Guesses):string|null {
  if([...ciphertext.matchAll(/[A-Za-z]/g)].some(m=>!guesses[m[0].toUpperCase()])) return null;
  return ciphertext.replace(/[A-Za-z]/g,c=>guesses[c.toUpperCase()]!);
}
