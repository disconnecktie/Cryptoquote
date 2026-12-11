import {shareCopy} from '../localization/shareCopy';
import {useEffect,useRef,useState} from 'react';
import type {Theme} from './ThemePicker';
import {makeCard} from '../puzzles/shareCard';
import type {Achievement,CardFormat} from '../puzzles/shareCard';
export function AchievementCard({result,theme,onClose}:{result:Achievement;theme:Theme;onClose:()=>void}){
 const t=shareCopy[result.language??'en'];
 const dialog=useRef<HTMLDialogElement>(null);
 const [format,setFormat]=useState<CardFormat>('story');
 const [preview,setPreview]=useState<{file:File;url:string;format:CardFormat;theme:Theme}|null>(null);
 const [error,setError]=useState('');
 const [sharing,setSharing]=useState(false);
 useEffect(()=>{
  const node=dialog.current,previous=document.activeElement;
  node?.showModal();return()=>{node?.close();if(previous instanceof HTMLElement)previous.focus();};
 },[]);
 useEffect(()=>{
  // Ignore stale asynchronous renders and release object URLs when the selected format changes.
  let active=true,url='';
  setPreview(null);setError('');
  makeCard(result,format,theme).then(file=>{
   if(!active)return;
   url=URL.createObjectURL(file);setPreview({file,url,format,theme});
  }).catch(()=>{if(active)setError(t.renderError);});
  return()=>{active=false;if(url)URL.revokeObjectURL(url);};
 },[result.language,result.date,result.difficulty,result.elapsedMs,result.streak,format,theme]);
 const ready=preview&&preview.format===format&&preview.theme===theme?preview:null;
 let native=false;
 try{native=!!ready&&typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[ready.file]});}catch{/* download fallback */}
 async function share(){
  if(!ready)return;
  setSharing(true);setError('');
  try{await navigator.share({files:[ready.file]});}
  catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))setError(t.shareError);}
  finally{setSharing(false);}
 }
 return <dialog ref={dialog} className="player-help achievement-dialog" aria-labelledby="achievement-title" onCancel={e=>{e.preventDefault();onClose();}}>
  <div className="help-heading"><h2 id="achievement-title">{t.title}</h2><button autoFocus onClick={onClose} aria-label={t.close}>×</button></div>
  <p>{t.intro}</p>
  <div className="actions" role="group" aria-label={t.format}>
   <button aria-pressed={format==='story'} onClick={()=>setFormat('story')}>{t.story}</button>
   <button aria-pressed={format==='feed'} onClick={()=>setFormat('feed')}>{t.feed}</button>
  </div>
  {ready?<img className="achievement-preview" src={ready.url} alt={t.preview}/>:!error&&<p role="status">{t.preparing}</p>}
  <div className="actions">
   {native&&<button className="primary-action" disabled={sharing} onClick={share}>{t.share}</button>}
   {ready&&<a className="image-download" href={ready.url} download={ready.file.name}>{t.download}</a>}
  </div>
  {error&&<p role="status">{error}</p>}
  <p className="stats-note">{t.note}</p>
 </dialog>;
}
