import {interfaceCopy,interpolate} from '../localization/interfaceCopy';
import {messages} from '../localization/messages';
import {DIFFICULTIES,formatTime,summarize} from '../puzzles/statistics';
import {ENGLISH_ALPHABET,type AlphabetProfile} from '../engine';
import type {SavedSession} from '../puzzles/storage';
export function Statistics({records,today,profile=ENGLISH_ALPHABET}:{records:readonly SavedSession[];today:string;profile?:AlphabetProfile}){
 const t=interfaceCopy[profile.id];
 const levels=messages[profile.id].levels;
 const scoped=records.filter(r=>(r.language??'en')===profile.id);
 const total=summarize(scoped,today,undefined,profile);
 return <section className="panel statistics" aria-labelledby="statistics-title">
  <h2 id="statistics-title">{t.yourStats}</h2>
  <p className="stats-note">{t.statsNote}</p>
  <dl className="stats-overview">
   {[[total.started,t.started],[total.solved,t.solvedCount],[total.rate+'%',t.rate],[total.current,t.current],[total.longest,t.longest]].map(([value,label])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>
  <p className="stats-note">{t.todayHints} {scoped.filter(r=>r.date===today).at(-1)?.hintCount??0} · {t.allTime} {total.hintCount}</p>
  <div className="stats-breakdown">{DIFFICULTIES.map(d=>{
   const s=summarize(scoped,today,d,profile);
   return <section key={d} aria-label={interpolate(t.levelStats,{level:levels[d]})}><h3>{levels[d]}</h3><dl>
    <div><dt>{t.solvedCount}</dt><dd>{s.solved}</dd></div><div><dt>{t.current}</dt><dd>{s.current}</dd></div><div><dt>{t.longest}</dt><dd>{s.longest}</dd></div>
    {d==='easy'&&<><div><dt>{t.hints}</dt><dd>{s.hintCount}</dd></div><div><dt>{t.avgHints}</dt><dd>{s.averageHints===null?'—':profile.id==='pl'?s.averageHints.toLocaleString('pl-PL',{minimumFractionDigits:1,maximumFractionDigits:1}):s.averageHints.toFixed(1)}</dd></div></>}
    <div><dt>{t.bestTime}</dt><dd>{s.best===null?'—':formatTime(s.best)}</dd></div><div><dt>{t.avgTime}</dt><dd>{s.average===null?'—':formatTime(s.average)}</dd></div>
   </dl></section>;
  })}</div>
  <p className="stats-note">{t.statsFooter}</p>
 </section>;
}
