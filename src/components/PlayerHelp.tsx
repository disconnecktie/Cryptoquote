import {interfaceCopy} from '../localization/interfaceCopy';
import type {LanguageId} from '../localization/languages';
import {useEffect,useRef} from 'react';
import {APP_VERSION} from '../appInfo';

export const HELP_KEY='cryptoquote:help:v1';
export function firstVisit(){
  try{return localStorage.getItem(HELP_KEY)!=='seen';}catch{return false;}
}
export function rememberHelp(){
  try{localStorage.setItem(HELP_KEY,'seen');}catch{/* still dismissible */}
}
export function PlayerHelp({kind,onClose,language='en'}:{kind:'help'|'about';onClose:()=>void;language?:LanguageId}){
  const t=interfaceCopy[language];
  const example=language==='pl'?{plain:'MAMĄ',cipher:'BCBĆ'}:{plain:'HELLO',cipher:'XQMMP'};
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const node=dialog.current;
    // Native modal focus is temporary; return the player to the previous control on dismissal.
    const previous=document.activeElement;
    node?.showModal();
    return ()=>{node?.close();if(previous instanceof HTMLElement)previous.focus();};
  },[]);
  return <dialog ref={dialog} className="player-help" aria-labelledby="help-title"
    onCancel={event=>{event.preventDefault();onClose();}}>
    <div className="help-heading"><h2 id="help-title">{kind==='help'?(language==='pl'?'Jak grać':'How to Play'):t.aboutTitle}</h2><button autoFocus aria-label={t.close} onClick={onClose}>×</button></div>
    {kind==='help'?<>
      <p>{t.helpIntro}</p>
      <div className="help-example" aria-label={t.exampleLabel}>
        {[...example.plain].map((letter,i)=><span key={i}><strong>{letter}</strong><small>{example.cipher[i]}</small></span>)}
      </div>
      <p className="help-note">{t.exampleNote}</p>
      <ol><li>{t.step1}</li><li>{t.step2}</li><li>{t.step3}</li><li>{t.step4}</li></ol>
      <h3>{language==='pl'?'Poziom trudności':'Difficulty'}</h3>
      <dl><dt>{t.easy}</dt><dd>{t.easyHelp}</dd><dt>{t.medium}</dt><dd>{t.mediumHelp}</dd><dt>{t.hard}</dt><dd>{t.hardHelp}</dd></dl>
      <p>{t.coachHelp}</p>
      <p>{t.difficultyHelp}</p>
      <p>{t.advanceHelp}</p>
      <p>{t.dailyHelp}</p>
    </>:<>
      <p>{t.aboutIntro}</p>
      <p>{t.version} {APP_VERSION}</p>
      <p>{t.account}</p>
      <p>{t.developed}</p>
      <p><a href="/">{t.explore}</a></p>
    </>}
    <button className="primary-action" onClick={onClose}>{kind==='help'?t.letsPlay:t.back}</button>
  </dialog>;
}
