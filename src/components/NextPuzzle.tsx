import {interfaceCopy} from '../localization/interfaceCopy';
import type {LanguageId} from '../localization/languages';
import {useEffect,useState} from 'react';
import {countdown,nextPuzzleTime} from '../puzzles/experience';
export function NextPuzzle({date,language='en'}:{date:string;language?:LanguageId}){
 const t=interfaceCopy[language];
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{
  const tick=()=>setNow(Date.now());
  const id=window.setInterval(tick,1000);
  document.addEventListener('visibilitychange',tick);
  return ()=>{window.clearInterval(id);document.removeEventListener('visibilitychange',tick);};
 },[]);
 const ready=now>=nextPuzzleTime(date);
 return <section className="next-puzzle" aria-label={t.nextLabel}>
  <h2>{ready?t.newAvailable:t.nextIn}</h2>
  {ready?<button className="primary-action" onClick={()=>window.location.reload()}>{t.playNew}</button>:<><time aria-label={t.timeUntil}>{countdown(date,now)}</time><p>{t.midnight}</p></>}
 </section>;
}
