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
    id:'wrong:'+c,kind:'reconsider',letters:[c],
    message:'Reconsider your guess for encrypted '+c+'. It does not fit the quotation. Check its highlighted occurrences before trying another letter.'
  });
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
    const add=(group:number,kind:ContextHint['kind'],message:string)=>groups[group]!.push({id:kind+':'+i,kind,message,letters:unknown,wordIndex:i});
    if(letters.length===1)add(0,'single','The highlighted one-letter word is a useful starting point. In ordinary English, single-letter words are usually A or I. Check which possibility fits your existing substitutions.');
    if(/[A-Za-z]['’][A-Za-z]/.test(word))add(1,'contraction','Notice the apostrophe in the highlighted word. English contractions and possessives often have short endings; compare the letters before and after it with your current guesses.');
    if(/([A-Za-z])\1/i.test(word))add(2,'double','The highlighted word contains adjacent repeated letters. Common English doubles include LL, EE, SS and OO. Consider the word length and which letters are already assigned.');
    if(unknown.length===1&&unique.length>1)add(3,'partial','Only one distinct encrypted letter remains in this highlighted word. Read the known letters in order and consider which English word fits all occurrences.');
    else if(unique.length<letters.length||letters.length<=3)add(4,'pattern','Look at the highlighted word’s length and repeated-letter pattern. Short words and recurring positions can help narrow down possible English words.');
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
  const next=hints.find(h=>!seen.includes(h.id));
  if(next)return next;
  return {id:'fallback',kind:'fallback',letters:[],message:hints.length
    ? 'You have explored the available clues for these guesses. Try a substitution, or request another hint to revisit a clue.'
    : 'Review the substitution tracker and compare your guesses with repeated word patterns. Try a different substitution to uncover more clues.'};
}
