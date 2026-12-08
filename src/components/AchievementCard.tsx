import {useEffect,useRef,useState} from 'react';
import type {Theme} from './ThemePicker';
import {makeCard} from '../puzzles/shareCard';
import type {Achievement,CardFormat} from '../puzzles/shareCard';
export function AchievementCard({result,theme,onClose}:{result:Achievement;theme:Theme;onClose:()=>void}){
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
  let active=true,url='';
  setPreview(null);setError('');
  makeCard(result,format,theme).then(file=>{
   if(!active)return;
   url=URL.createObjectURL(file);setPreview({file,url,format,theme});
  }).catch(()=>{if(active)setError('Could not create image. Text sharing is still available.');});
  return()=>{active=false;if(url)URL.revokeObjectURL(url);};
 },[result.date,result.difficulty,result.elapsedMs,result.streak,format,theme]);
 const ready=preview&&preview.format===format&&preview.theme===theme?preview:null;
 let native=false;
 try{native=!!ready&&typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[ready.file]});}catch{/* download fallback */}
 async function share(){
  if(!ready)return;
  setSharing(true);setError('');
  try{await navigator.share({files:[ready.file]});}
  catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))setError('Image sharing unavailable. Download the PNG instead.');}
  finally{setSharing(false);}
 }
 return <dialog ref={dialog} className="player-help achievement-dialog" aria-labelledby="achievement-title" onCancel={e=>{e.preventDefault();onClose();}}>
  <div className="help-heading"><h2 id="achievement-title">Share your achievement</h2><button autoFocus onClick={onClose} aria-label="Close share preview">×</button></div>
  <p>Choose a format, then share or save your spoiler-free card.</p>
  <div className="actions" role="group" aria-label="Image format">
   <button aria-pressed={format==='story'} onClick={()=>setFormat('story')}>Story · 9:16</button>
   <button aria-pressed={format==='feed'} onClick={()=>setFormat('feed')}>Feed · 4:5</button>
  </div>
  {ready?<img className="achievement-preview" src={ready.url} alt="Cryptoquote achievement card preview"/>:!error&&<p role="status">Preparing image…</p>}
  <div className="actions">
   {native&&<button className="primary-action" disabled={sharing} onClick={share}>Share image</button>}
   {ready&&<a className="image-download" href={ready.url} download={ready.file.name}>Download PNG</a>}
  </div>
  {error&&<p role="status">{error}</p>}
  <p className="stats-note">For Instagram, choose it in your device's share menu if available, or upload the saved PNG. The printed URL is not a clickable link inside the image.</p>
 </dialog>;
}
