import type {Guesses} from './play';
/** Find the next blank occurrence, starting at the actual selected tile. */
export function nextBlankOccurrence(letters:readonly string[],selectedIndex:number,guesses:Guesses):number|undefined {
 const start=Number.isInteger(selectedIndex)&&selectedIndex>=0&&selectedIndex<letters.length?selectedIndex:-1;
 // Search at most one full cycle, skipping every occurrence whose symbol already has a guess.
 for(let step=1;step<=letters.length;step++){
  const index=(start+step)%letters.length;
  const letter=letters[index];
  if(letter&&!guesses[letter])return index;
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
