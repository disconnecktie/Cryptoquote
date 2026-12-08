import type {Guesses} from './play';
export const ADVANCE_KEY='cryptoquote:advance:v1';
export function readAdvance():boolean {
 try{return localStorage.getItem(ADVANCE_KEY)==='on';}catch{return false;}
}
/** Wrap once through distinct encrypted letters in quotation order. */
export function nextUnassigned(letters:readonly string[],selected:string,guesses:Guesses):string|undefined {
 const start=letters.indexOf(selected);
 for(let step=1;step<=letters.length;step++){
  const letter=letters[(start+step)%letters.length];
  if(letter&&!guesses[letter])return letter;
 }
 return undefined;
}
export function nextPuzzleTime(date:string):number {
 return Date.parse(date+'T00:00:00Z')+86400000;
}
export function countdown(date:string,now:number):string {
 const seconds=Math.max(0,Math.ceil((nextPuzzleTime(date)-now)/1000));
 return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}
