import type {SavedSession} from './storage';
import {formatTime} from './statistics';
import {shareCopy,streakLabel} from '../localization/shareCopy';
export function resultText(session:SavedSession,streak=0):string|null {
 if(!session.started||session.status!=='solved')return null;
 const difficulty=session.play.easiest;
 if(session.language==='pl'){
  const lines=['🧩 Cryptoquote · '+session.date+' (UTC)','✓ Rozwiązano · '+shareCopy.pl.levels[difficulty]+(session.elapsedMs>0?' · '+formatTime(session.elapsedMs):'')];
  if(Number.isSafeInteger(streak)&&streak>1)lines.push('🔥 '+streakLabel(streak,'pl'));
  return [...lines,'https://telaryn.app/cryptoquote/'].join('\n');
 }
 const label=difficulty[0]!.toUpperCase()+difficulty.slice(1);
 const lines=['🧩 Cryptoquote · '+session.date+' (UTC)','✓ Solved · '+label+(session.elapsedMs>0?' · '+formatTime(session.elapsedMs):'')];
 if(Number.isSafeInteger(streak)&&streak>1)lines.push('🔥 '+streak+'-day streak');
 return [...lines,'https://telaryn.app/cryptoquote/'].join('\n');
}
