import {POLISH_PATTERNS} from '../puzzles/polishHints';
import {ENGLISH_ALPHABET,POLISH_ALPHABET,type AlphabetProfile} from '../engine';
import {createDailyPuzzle,createPolishDailyResolver,type DailyPuzzle} from '../puzzles';
import {POLISH_BETA_CATALOG} from '../data/polish-beta';

export type LanguageId='en'|'pl';
export interface LanguageProfile {
 readonly id:LanguageId;
 readonly label:string;
 readonly alphabet:AlphabetProfile;
 readonly resolve:(date?:string)=>DailyPuzzle;
}
export const LANGUAGE_KEY='cryptoquote:language:v1';
const en:LanguageProfile=Object.freeze({id:'en',label:'English',alphabet:ENGLISH_ALPHABET,resolve:createDailyPuzzle});
const pl:LanguageProfile=Object.freeze({id:'pl',label:'Polski (beta)',alphabet:POLISH_ALPHABET,resolve:createPolishDailyResolver({
  epoch:'2026-12-10',datasetVersion:'pl-beta-data-v1',scheduleVersion:'pl-beta-schedule-v1',keywordPoolVersion:'pl-beta-keywords-v1',
  catalog:POLISH_BETA_CATALOG,schedule:POLISH_BETA_CATALOG.map(q=>q.id),keywords:['SZYFR','ŻÓŁĆ','MYŚL'],patterns:POLISH_PATTERNS
})});
export const languages:readonly LanguageProfile[]=Object.freeze([en,pl]);
export function readLanguage(storage:Pick<Storage,'getItem'>,available=languages):LanguageProfile{
 try{const saved=storage.getItem(LANGUAGE_KEY);return available.find(p=>p.id===saved)??en;}catch{return en;}
}
export function rememberLanguage(storage:Pick<Storage,'setItem'>,language:LanguageProfile):void{
 try{storage.setItem(LANGUAGE_KEY,language.id);}catch{/* preference remains in memory */}
}
export const defaultLanguage=en;
