import {useEffect,useRef,useState} from 'react';

/** Foreground time, not wall time between visits. Checkpoint on lifecycle events. */
export function useActiveClock(initial:number,running:boolean,onCheckpoint:(ms:number)=>void){
 const elapsed=useRef(initial);
 const since=useRef<number|null>(null);
 const [display,setDisplay]=useState(initial);
 const checkpoint=useRef(onCheckpoint);
 useEffect(()=>{checkpoint.current=onCheckpoint;},[onCheckpoint]);
 // Monotonic elapsed time is accumulated only during active intervals; wall-clock changes do not count.
 function sample(){
  if(since.current!==null){
   const now=performance.now();
   elapsed.current+=Math.max(0,Math.floor(now-since.current));
   since.current=now;
  }
  return elapsed.current;
 }
 useEffect(()=>{
  const flush=()=>{const ms=sample();setDisplay(ms);checkpoint.current(ms);};
  // Flush before clearing the interval anchor so blur and lifecycle transitions do not lose active time.
  const pause=()=>{flush();since.current=null;};
  const resume=()=>{if(running&&document.visibilityState==='visible'&&document.hasFocus()&&since.current===null)since.current=performance.now();};
  const sync=()=>{if(document.visibilityState==='visible'&&document.hasFocus())resume();else pause();};
  sync();
  const tick=window.setInterval(()=>{if(since.current!==null)flush();},1000);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('blur',pause);
  window.addEventListener('focus',resume);
  window.addEventListener('pagehide',pause);
  window.addEventListener('pageshow',resume);
  return ()=>{
   window.clearInterval(tick);
   document.removeEventListener('visibilitychange',sync);
   window.removeEventListener('blur',pause);
   window.removeEventListener('focus',resume);
   window.removeEventListener('pagehide',pause);
   window.removeEventListener('pageshow',resume);
   pause();
  };
 },[running]);
 return {display,read:sample};
}
