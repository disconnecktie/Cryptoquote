import {POLISH_PATTERNS} from '../puzzles/polishHints';
import {ENGLISH_ALPHABET,POLISH_ALPHABET,type AlphabetProfile} from '../engine';
import {createDailyPuzzle,createPolishDailyResolver,type DailyPuzzle} from '../puzzles';
import type {Quotation} from '../data';

export type LanguageId='en'|'pl';
export interface LanguageProfile {
 readonly id:LanguageId;
 readonly label:string;
 readonly alphabet:AlphabetProfile;
 readonly resolve:(date?:string)=>DailyPuzzle;
}
export const LANGUAGE_KEY='cryptoquote:language:v1';
const en:LanguageProfile=Object.freeze({id:'en',label:'English',alphabet:ENGLISH_ALPHABET,resolve:createDailyPuzzle});
function developmentPolish():LanguageProfile{
 const fixture:Quotation={id:'dev-example',text:'Zażółć gęślą jaźń! Łódź, źródło i ścieżka.',author:'Przykład testowy',sourceTitle:'Dane testowe',sourceUrl:'https://example.invalid/',sourceLocation:'fixture',publicationYear:1900,reuseBasis:'public-domain-us',reuseNote:'Synthetic development fixture, not a provenance claim'};
 return Object.freeze({id:'pl',label:'Polski',alphabet:POLISH_ALPHABET,resolve:createPolishDailyResolver({
  epoch:'2027-01-01',datasetVersion:'dev-data-v1',scheduleVersion:'dev-schedule-v1',keywordPoolVersion:'dev-keywords-v1',catalog:[fixture],schedule:[fixture.id],keywords:['SZYFR','ŻÓŁĆ','MYŚL'],patterns:POLISH_PATTERNS
 })});
}
// Vite statically removes the development branch from production builds.
// Never enable this fixture through a URL, local storage or runtime flag.
export const languages:readonly LanguageProfile[]=Object.freeze(import.meta.env.DEV?[en,developmentPolish()]:[en]);
export function readLanguage(storage:Pick<Storage,'getItem'>,available=languages):LanguageProfile{
 try{const saved=storage.getItem(LANGUAGE_KEY);return available.find(p=>p.id===saved)??en;}catch{return en;}
}
export function rememberLanguage(storage:Pick<Storage,'setItem'>,language:LanguageProfile):void{
 try{storage.setItem(LANGUAGE_KEY,language.id);}catch{/* preference remains in memory */}
}
export const defaultLanguage=en;
