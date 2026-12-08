import {useState} from 'react';
export function ShareResult({text}:{text:string}){
 const [message,setMessage]=useState('');
 const [manual,setManual]=useState(false);
 async function copy(){
  try {await navigator.clipboard.writeText(text);setMessage('Result copied.');setManual(false);}
  catch {setManual(true);setMessage('Clipboard unavailable. Select and copy the result below.');}
 }
 return <div className="share-result">
  <button className="primary-action" onClick={copy}>Copy result</button>
  <p role="status">{message}</p>
  {manual&&<textarea aria-label="Spoiler-free result" readOnly value={text} rows={3} onFocus={e=>e.currentTarget.select()}/>}
 </div>;
}
