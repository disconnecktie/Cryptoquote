import {DIFFICULTIES,formatTime,summarize} from '../puzzles/statistics';
import {ENGLISH_ALPHABET,type AlphabetProfile} from '../engine';
import type {SavedSession} from '../puzzles/storage';
export function Statistics({records,today,profile=ENGLISH_ALPHABET}:{records:readonly SavedSession[];today:string;profile?:AlphabetProfile}){
 const scoped=records.filter(r=>(r.language??'en')===profile.id);
 const total=summarize(scoped,today,undefined,profile);
 return <section className="panel statistics" aria-labelledby="statistics-title">
  <h2 id="statistics-title">Your statistics</h2>
  <p className="stats-note">Saved on this browser · UTC daily results</p>
  <dl className="stats-overview">
   {[[total.started,'Started'],[total.solved,'Solved'],[total.rate+'%','Completion rate'],[total.current,'Current streak'],[total.longest,'Best streak']].map(([value,label])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>
  <p className="stats-note">Contextual hints requested today: {scoped.filter(r=>r.date===today).at(-1)?.hintCount??0} · All-time: {total.hintCount}</p>
  <div className="stats-breakdown">{DIFFICULTIES.map(d=>{
   const s=summarize(scoped,today,d,profile);
   return <section key={d} aria-label={d+' statistics'}><h3>{d}</h3><dl>
    <div><dt>Solved</dt><dd>{s.solved}</dd></div><div><dt>Current streak</dt><dd>{s.current}</dd></div><div><dt>Best streak</dt><dd>{s.longest}</dd></div>
    {d==='easy'&&<><div><dt>Hints requested</dt><dd>{s.hintCount}</dd></div><div><dt>Average hints per solve</dt><dd>{s.averageHints===null?'—':s.averageHints.toFixed(1)}</dd></div></>}
    <div><dt>Best time</dt><dd>{s.best===null?'—':formatTime(s.best)}</dd></div><div><dt>Average time</dt><dd>{s.average===null?'—':formatTime(s.average)}</dd></div>
   </dl></section>;
  })}</div>
  <p className="stats-note">Streaks count consecutive UTC days at the credited difficulty. Earlier untimed solves count toward completions, not time records. Hint counts began in v1.1.0; earlier solves had no contextual coach.</p>
 </section>;
}
