import {POLISH_ALPHABET,normalizeText} from '../engine';
import {letterOccurrences} from './input';
import type {Guesses} from './play';
import type {ContextHint} from './hints';

// Draft linguistic guidance, pending fluent review; examples are not a frequency ranking.
export const POLISH_PATTERNS=Object.freeze([
 'Przykłady wyrazów jednoliterowych: a, i, o, u, w, z.',
 'Zwróć uwagę na dwuznaki: sz, cz, rz, ch, dz, dź, dż.',
 'Sprawdź powtarzające się litery i końcówki wyrazów, np. -nie, -ami, -ego.',
 'Znaki diakrytyczne są odrębnymi literami. Częstotliwość nie przesądza o odpowiedzi.'
]);
const letters=(text:string)=>letterOccurrences(text,POLISH_ALPHABET);
const order=POLISH_ALPHABET.letters;

/** Solution is consulted solely to identify wrong existing assignments. */
export function polishContextualHints(ciphertext:string,solution:string,guesses:Guesses):ContextHint[]{
 const hints:ContextHint[]=[];
 const normalized=normalizeText(ciphertext,POLISH_ALPHABET);
 const chars=letters(normalized),plain=letters(solution);
 const counts=new Map<string,number>(),wrong=new Set<string>();
 chars.forEach((c,i)=>{
  counts.set(c,(counts.get(c)??0)+1);
  if(plain.length===chars.length&&guesses[c]&&guesses[c]!==plain[i])wrong.add(c);
 });
 // Alphabet order breaks equal-frequency ties consistently without relying on browser collation.
 const ranked=[...counts].sort((a,b)=>b[1]-a[1]||order.indexOf(a[0])-order.indexOf(b[0]));
 for(const [c] of ranked)if(wrong.has(c))hints.push({
  id:'wrong:'+c+':'+guesses[c],kind:'reconsider',letters:[c],
  message:'Sprawdź ponownie podstawienie dla zaszyfrowanej litery '+c+'. Nie pasuje ono do cytatu. Przyjrzyj się wyróżnionym wystąpieniom tej litery.'
 });
 const groups:ContextHint[][]=[[],[],[],[]];
 const seenWords=new Set<string>();
 normalized.split(/(\s+)/).forEach((word,i)=>{
  const chars=letters(word),unique=[...new Set(chars)],unknown=unique.filter(c=>!guesses[c]);
  if(!unknown.length||unique.some(c=>wrong.has(c)))return;
  const signature=chars.join('');
  if(seenWords.has(signature))return;
  seenWords.add(signature);
  const add=(group:number,kind:ContextHint['kind'],message:string,targets=unknown)=>groups[group]!.push({id:kind+':'+i,kind,message,letters:targets,wordIndex:i});
  const repeated=unknown.filter(c=>chars.filter(l=>l===c).length>1);
  // Only actual adjacent occurrences, not letters separated by punctuation.
  const doubles=unknown.filter(c=>normalizeText(word,POLISH_ALPHABET).toUpperCase().includes(c+c));
  if(unknown.length===1&&unique.length>1)add(0,'partial','W wyróżnionym wyrazie pozostała tylko jedna różna zaszyfrowana litera. Odczytaj znane litery po kolei i sprawdź, jaki polski wyraz pasuje do wszystkich wystąpień.');
  if(chars.length===1)add(1,'single','Wyróżniony wyraz ma jedną literę. W języku polskim takimi wyrazami są między innymi A, I, O, U, W i Z. Sprawdź, co pasuje do dotychczasowych podstawień.');
  if(doubles.length)add(2,'double','W wyróżnionym wyrazie dwie takie same litery występują obok siebie. Sprawdź ich położenie i wykorzystaj znane litery, aby zawęzić możliwości.',doubles);
  else if(repeated.length)add(3,'pattern','Zwróć uwagę na powtarzające się, jeszcze nieodgadnięte litery. Ich położenie może pomóc w rozpoznaniu polskiego wyrazu.',repeated);
  else if(chars.length>1&&chars.length<=3)add(3,'pattern','Wykorzystaj długość wyróżnionego wyrazu i znane litery. Rozważ krótkie polskie wyrazy, nie zmieniając już poprawnych podstawień.');
 });
 hints.push(...groups.flat());
 for(const [c,count] of ranked)if(!guesses[c])hints.push({
  id:'frequency:'+c,kind:'frequency',letters:[c],
  message:'Liczba wystąpień zaszyfrowanej litery '+c+': '+count+'. Porównaj wyróżnione miejsca i rozważ częste polskie litery, np. A, I, E, O. Częstotliwość jest wskazówką, nie dowodem.'
 });
 return hints;
}
export function nextPolishContextHint(ciphertext:string,solution:string,guesses:Guesses,seen:readonly string[]):ContextHint{
 const hints=polishContextualHints(ciphertext,solution,guesses);
 return hints.find(h=>!seen.includes(h.id))??{
  id:'fallback',kind:'fallback',letters:[],message:hints.length
   ?'Wykorzystano dostępne wskazówki dla tych podstawień. Spróbuj zmienić podstawienie lub poproś o kolejną wskazówkę, aby wrócić do wcześniejszych.'
   :'Przejrzyj tabelę podstawień i porównaj powtarzające się wzorce wyrazów. Spróbuj innego podstawienia, aby odkryć kolejne wskazówki.'
 };
}
