import type {Guesses} from './play';

export const HINT_COOLDOWN_MS=30_000;
export function hintWaitSeconds(availableAt:number,now:number):number{
  return Math.min(HINT_COOLDOWN_MS/1000,Math.max(0,Math.ceil((availableAt-now)/1000)));
}

export interface ContextHint {
  readonly id:string;
  readonly kind:'reconsider'|'single'|'contraction'|'double'|'pattern'|'partial'|'frequency'|'fallback';
  readonly message:string;
  readonly letters:readonly string[];
  readonly wordIndex?:number;
}

const ascii=(text:string)=>text.match(/[A-Za-z]/g)?.map(c=>c.toUpperCase())??[];

/** Read-only coaching. The solution is used solely to detect incorrect guesses;
 * no plaintext from it is returned. Word indices match the rendered split. */
export function contextualHints(ciphertext:string,solution:string,guesses:Guesses):ContextHint[]{
  const hints:ContextHint[]=[];
  const chars=ascii(ciphertext), plain=ascii(solution);
  const counts=new Map<string,number>();
  const wrong=new Set<string>();
  chars.forEach((c,i)=>{
    counts.set(c,(counts.get(c)??0)+1);
    if(guesses[c]&&guesses[c]!==plain[i]&&plain.length===chars.length)wrong.add(c);
  });
  const ranked=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  for(const [c] of ranked)if(wrong.has(c))hints.push({
    id:'wrong:'+c+':'+guesses[c],kind:'reconsider',letters:[c],
    message:'Reconsider your guess for encrypted '+c+'. It does not fit the quotation. Check its highlighted occurrences before trying another letter.'
  });
  // Word indices include whitespace tokens, matching the rendered quotation's split.
  const seenWords=new Set<string>();
  const words=ciphertext.split(/(\s+)/);
  const groups:ContextHint[][]=[[],[],[],[],[]];
  words.forEach((word,i)=>{
    const letters=ascii(word), unique=[...new Set(letters)];
    const unknown=unique.filter(c=>!guesses[c]);
    if(!unknown.length||unique.some(c=>wrong.has(c)))return;
    const signature=word.toUpperCase().replace(/[^A-Z'’]/g,'');
    if(seenWords.has(signature))return;
    seenWords.add(signature);
    const add=(group:number,kind:ContextHint['kind'],message:string,targets=unknown)=>groups[group]!.push({id:kind+':'+i,kind,message,letters:targets,wordIndex:i});
    const repeated=unknown.filter(c=>letters.filter(l=>l===c).length>1);
    const doubles=unknown.filter(c=>new RegExp(c+c,'i').test(word));
    const ending=ascii(word.match(/['’]([A-Za-z]+)/)?.[1]??'');
    const unresolvedEnding=[...new Set(ending.filter(c=>!guesses[c]))];
    if(letters.length===1)add(1,'single','The highlighted one-letter word is a useful starting point. In ordinary English, single-letter words are usually A or I. Check which possibility fits your existing substitutions.');
    if(unresolvedEnding.length&&/[A-Za-z]['’][A-Za-z]/.test(word))add(2,'contraction','Notice the apostrophe in the highlighted word. English contractions and possessives often have short endings; compare the unresolved ending with your current guesses.',unresolvedEnding);
    if(doubles.length)add(3,'double','The highlighted word contains adjacent repeated letters. Common English doubles include LL, EE, SS and OO. Consider the unresolved repeated letter and which letters are already assigned.',doubles);
    if(unknown.length===1&&unique.length>1)add(0,'partial','Only one distinct encrypted letter remains in this highlighted word. Read the known letters in order and consider which English word fits all occurrences.');
    else if(repeated.length&&!doubles.length)add(4,'pattern','Look at the unresolved repeated letter in the highlighted word. Its recurring positions can help narrow down possible English words.',repeated);
    else if(letters.length<=3&&letters.length>1&&!repeated.length)add(4,'pattern','Use the highlighted short word’s length and your existing guesses to narrow down possible English words.');
  });
  hints.push(...groups.flat());
  for(const [c,count] of ranked)if(!guesses[c])hints.push({
    id:'frequency:'+c,kind:'frequency',letters:[c],
    message:'Encrypted '+c+' appears '+count+' time'+(count===1?'':'s')+'. Compare its highlighted occurrences and consider common English letters such as E, T and A. Frequency is a clue, not proof.'
  });
  return hints;
}

/** Cycle only after every currently useful suggestion has been offered. */
export function nextContextHint(ciphertext:string,solution:string,guesses:Guesses,seen:readonly string[]):ContextHint{
  const hints=contextualHints(ciphertext,solution,guesses);
  // The caller clears the seen list only after fallback, not after each substitution.
  const next=hints.find(h=>!seen.includes(h.id));
  if(next)return next;
  return {id:'fallback',kind:'fallback',letters:[],message:hints.length
    ? 'You have explored the available clues for these guesses. Try a substitution, or request another hint to revisit a clue.'
    : 'Review the substitution tracker and compare your guesses with repeated word patterns. Try a different substitution to uncover more clues.'};
}
