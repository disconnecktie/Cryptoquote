import { ENGLISH_ALPHABET, normalizeText, foldLetter, type AlphabetProfile } from '../engine';

/** Canonical ordered occurrences, shared by rendering, selection and persistence. */
export function letterOccurrences(text:string,profile:AlphabetProfile=ENGLISH_ALPHABET):string[]{
  const letters:string[]=[];
  for(const c of normalizeText(text,profile)){
    const symbol=foldLetter(c,profile);
    if(symbol!==undefined)letters.push(symbol);
  }
  return letters;
}

const englishRows=Object.freeze(['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']);
// Polish keys expose diacritics explicitly and exclude Q, V and X from the puzzle alphabet.
const polishRows=Object.freeze(['WERTYUIOP','ASDFGHJKL','ZCBNM','ĄĆĘŁŃÓŚŹŻ']);
export function keyboardRows(profile:AlphabetProfile=ENGLISH_ALPHABET):readonly string[]{
  return profile.id==='pl'?polishRows:englishRows;
}

export interface PuzzleKey {
  readonly key:string;
  readonly altKey:boolean;
  readonly ctrlKey:boolean;
  readonly metaKey:boolean;
  readonly isComposing:boolean;
  getModifierState(key:'AltGraph'):boolean;
}
export type PuzzleKeyAction={kind:'letter';letter:string}|{kind:'clear'}|{kind:'move';direction:-1|1};

/** Only consume supported printable letters with AltGraph; preserve other shortcuts. */
export function puzzleKeyAction(event:PuzzleKey,profile:AlphabetProfile=ENGLISH_ALPHABET):PuzzleKeyAction|undefined{
  if(event.isComposing||event.metaKey)return undefined;
  const altGraph=profile.id==='pl'&&event.getModifierState('AltGraph');
  const symbol=foldLetter(normalizeText(event.key,profile),profile);
  if(event.ctrlKey||event.altKey||altGraph){
    return altGraph&&symbol!==undefined&&'ĄĆĘŁŃÓŚŹŻ'.includes(symbol)?{kind:'letter',letter:symbol}:undefined;
  }
  if(symbol!==undefined)return {kind:'letter',letter:symbol};
  if(event.key==='Backspace'||event.key==='Delete')return {kind:'clear'};
  if(event.key==='ArrowLeft'||event.key==='ArrowRight')return {kind:'move',direction:event.key==='ArrowRight'?1:-1};
  return undefined;
}
