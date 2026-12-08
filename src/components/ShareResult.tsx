import {useState} from 'react';
import {AchievementCard} from './AchievementCard';
import type {Achievement} from '../puzzles/shareCard';
import type {Theme} from './ThemePicker';
export function ShareResult({text,achievement,theme}:{text:string;achievement:Achievement;theme:Theme}){
 const [preview,setPreview]=useState(false);
 const [message,setMessage]=useState('');
 const [manual,setManual]=useState(false);
 const [sharing,setSharing]=useState(false);
 const payload={text};
 const canShare=typeof navigator.share==='function'&&(typeof navigator.canShare!=='function'||navigator.canShare(payload));
 async function copy(){
  try {await navigator.clipboard.writeText(text);setMessage('Result copied.');setManual(false);}
  catch {setManual(true);setMessage('Clipboard unavailable. Select and copy the result below.');}
 }
 async function share(){
  setSharing(true);setMessage('');
  try {await navigator.share(payload);setManual(false);}
  catch(error){
   if(!(error instanceof DOMException&&error.name==='AbortError'))setMessage('Sharing unavailable. Use Copy result instead.');
  }finally{setSharing(false);}
 }
 return <div className="share-result">
  <div className="actions">
   <button className="primary-action" onClick={()=>setPreview(true)}>Share achievement card</button>
   {canShare&&<button disabled={sharing} onClick={share}>Share result</button>}
   <button className={canShare?'':'primary-action'} onClick={copy}>Copy result</button>
  </div>
  <p role="status">{message}</p>
  {preview&&<AchievementCard result={achievement} theme={theme} onClose={()=>setPreview(false)}/>}
  {manual&&<textarea aria-label="Spoiler-free result" readOnly value={text} rows={3} onFocus={e=>e.currentTarget.select()}/>}
 </div>;
}
