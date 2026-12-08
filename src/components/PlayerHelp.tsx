import {useEffect,useRef} from 'react';
import {APP_VERSION} from '../appInfo';

export const HELP_KEY='cryptoquote:help:v1';
export function firstVisit(){
  try{return localStorage.getItem(HELP_KEY)!=='seen';}catch{return false;}
}
export function rememberHelp(){
  try{localStorage.setItem(HELP_KEY,'seen');}catch{/* still dismissible */}
}
export function PlayerHelp({kind,onClose}:{kind:'help'|'about';onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const node=dialog.current;
    const previous=document.activeElement;
    node?.showModal();
    return ()=>{node?.close();if(previous instanceof HTMLElement)previous.focus();};
  },[]);
  return <dialog ref={dialog} className="player-help" aria-labelledby="help-title"
    onCancel={event=>{event.preventDefault();onClose();}}>
    <div className="help-heading"><h2 id="help-title">{kind==='help'?'How to Play':'About Cryptoquote'}</h2><button autoFocus aria-label="Close dialog" onClick={onClose}>×</button></div>
    {kind==='help'?<>
      <p>Decode a hidden quotation by substituting each encrypted letter with its original letter.</p>
      <div className="help-example" aria-label="Example: encrypted X Q M M P decodes to H E L L O">
        {['H','E','L','L','O'].map((letter,i)=><span key={i}><strong>{letter}</strong><small>{'XQMMP'[i]}</small></span>)}
      </div>
      <p className="help-note">The repeated M becomes L in both places.</p>
      <ol><li>Choose a difficulty, then select Start puzzle.</li><li>Select an encrypted letter and type your guess or use the on-screen keyboard. Matching letters update together.</li><li>Each encrypted letter maps to exactly one original letter. Spaces and punctuation are unchanged.</li><li>Use Undo, Redo, or Clear to revise guesses. Complete the quotation to discover its author and source.</li></ol>
      <h3>Difficulty</h3>
      <dl><dt>Easy</dt><dd>One solved letter, frequency analysis, common English patterns and the I'm Stuck contextual coach.</dd><dt>Medium</dt><dd>One solved letter.</dd><dt>Hard</dt><dd>No hints.</dd></dl>
      <p>In Easy mode, select I'm Stuck for guidance based on your current guesses. Highlighted letters or words identify where to look. A 30-second cooldown gives you time to try each clue. Requests are counted in your local statistics; guesses and solving time remain yours.</p>
      <p>You can reduce difficulty after starting, but cannot increase it. Revealing the answer ends today's attempt without a solve.</p>
      <p>After a new valid guess, selection automatically advances to the next blank letter in the quotation, skipping filled letters and wrapping at the end. Select any letter to edit it; clearing or entering a rejected guess does not move selection.</p>
      <p>A new puzzle arrives at midnight UTC. Reload for the new puzzle. Progress and statistics stay in this browser when storage is available.</p>
    </>:<>
      <p>One quotation, a new challenge every day. Cryptoquote is a free daily substitution puzzle with 365 curated historical quotations and source links.</p>
      <p>Version {APP_VERSION}</p>
      <p>No account is required. Your puzzle progress and preferences are saved in your browser when available.</p>
      <p>Developed independently using Telaryn's AI-assisted project management workflow.</p>
      <p><a href="/">Explore Telaryn</a></p>
    </>}
    <button className="primary-action" onClick={onClose}>{kind==='help'?"Let's Play":'Back to puzzle'}</button>
  </dialog>;
}
