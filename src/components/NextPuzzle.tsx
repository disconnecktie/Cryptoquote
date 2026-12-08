import {useEffect,useState} from 'react';
import {countdown,nextPuzzleTime} from '../puzzles/experience';
export function NextPuzzle({date}:{date:string}){
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{
  const tick=()=>setNow(Date.now());
  const id=window.setInterval(tick,1000);
  document.addEventListener('visibilitychange',tick);
  return ()=>{window.clearInterval(id);document.removeEventListener('visibilitychange',tick);};
 },[]);
 const ready=now>=nextPuzzleTime(date);
 return <section className="next-puzzle" aria-label="Next daily puzzle">
  <h2>{ready?'A new puzzle is available':'Next puzzle in'}</h2>
  {ready?<button className="primary-action" onClick={()=>window.location.reload()}>Play new puzzle</button>:<><time aria-label="Time until next puzzle">{countdown(date,now)}</time><p>New challenges arrive at midnight UTC.</p></>}
 </section>;
}
