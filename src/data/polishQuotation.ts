import {POLISH_ALPHABET,foldLetter} from '../engine';
import type {Quotation} from './quotation';

export interface ReviewedPolishQuotation extends Quotation {
 readonly originalLanguage:'pl';
 readonly authorDeathYear:number;
 readonly edition:string;
 readonly rightsEvidence:string;
 readonly reviewer:string;
 readonly reviewedOn:string;
 readonly status:'APPROVED';
}
const punctuation=/^[0-9\x20-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E\u2018\u2019\u201A\u201C\u201D\u201E\u2013\u2014\u2026]$/u;
export function normalizedPolishText(text:string):string {
 return [...text.normalize('NFC')].map(c=>foldLetter(c,POLISH_ALPHABET)??(/[0-9]/.test(c)?c:'')).join('');
}
function grams(s:string):Set<string>{
 return new Set(Array.from({length:Math.max(0,s.length-3)},(_,i)=>s.slice(i,i+4)));
}
function similar(a:string,b:string):boolean{
 if(a===b)return true;
 const x=grams(a),y=grams(b),common=[...x].filter(g=>y.has(g)).length;
 return common/(x.size+y.size-common||1)>=0.8;
}
function validDate(date:string):boolean{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date.startsWith('0000'))return false;
 const parsed=new Date(date+'T00:00:00Z');
 return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===date;
}
/** Structural gates only: a reviewer must verify the actual source and rights. */
export function validatePolishQuotations(records:readonly ReviewedPolishQuotation[],requireAnnual=false):string[]{
 const errors:string[]=[],ids=new Set<string>(),seen:{id:string;text:string}[]=[];
 if(requireAnnual&&records.length!==365)errors.push('Annual catalog must contain exactly 365 records');
 for(const [i,q] of records.entries()){
  const label=q.id||'record-'+i;
  if(!/^pl-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(q.id)||ids.has(q.id))errors.push(label+': invalid or duplicate Polish ID');
  ids.add(q.id);
  for(const key of ['text','author','sourceTitle','sourceLocation','reuseNote','edition','rightsEvidence','reviewer'] as const){
   if(typeof q[key]!=='string'||!q[key].trim())errors.push(label+': missing '+key);
  }
  try{const url=new URL(q.sourceUrl);if(url.protocol!=='https:'||url.username||url.password)throw Error();}catch{errors.push(label+': invalid HTTPS source URL');}
  if(q.originalLanguage!=='pl'||q.status!=='APPROVED'||!validDate(q.reviewedOn))errors.push(label+': approved original-language review required');
  if(q.reuseBasis!=='public-domain-us'||!Number.isInteger(q.publicationYear)||q.publicationYear<1||q.publicationYear>1930||!Number.isInteger(q.authorDeathYear)||q.authorDeathYear<1||q.authorDeathYear>1955)errors.push(label+': outside initial reuse policy');
  if(typeof q.text!=='string')continue;
  const letters=[...q.text].map(c=>foldLetter(c,POLISH_ALPHABET)).filter(c=>c!==undefined);
  if(q.text!==q.text.normalize('NFC')||q.text!==q.text.trim()||/ {2,}/.test(q.text)||letters.length<25||letters.length>180||new Set(letters).size<10||[...q.text].some(c=>foldLetter(c,POLISH_ALPHABET)===undefined&&!punctuation.test(c)))errors.push(label+': unsuitable Polish puzzle text');
  const text=normalizedPolishText(q.text);
  for(const previous of seen)if(similar(text,previous.text))errors.push(label+': potential duplicate of '+previous.id);
  seen.push({id:label,text});
 }
 return errors;
}
