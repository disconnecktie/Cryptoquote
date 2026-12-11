import { useEffect, useState, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { foldLetter, normalizeText } from './engine';
import { languages, defaultLanguage, readLanguage, rememberLanguage, type LanguageProfile } from './localization/languages';
import { messages } from './localization/messages';
import { interfaceCopy, interpolate } from './localization/interfaceCopy';
import { letterOccurrences, keyboardRows, puzzleKeyAction } from './puzzles/input';
import type { Difficulty } from './puzzles';
import { assign, candidate, changeDifficulty, newPlay, undo, redo, reset } from './puzzles/play';
import type { PlayState } from './puzzles/play';
import {freshSession,loadSession,saveSession} from './puzzles/storage';
import type {SavedSession} from './puzzles/storage';
import {readHistory,formatTime,summarize} from './puzzles/statistics';
import {useActiveClock} from './puzzles/activeClock';
import {Statistics} from './components/Statistics';
import {achievement} from './puzzles/shareCard';
import {ShareResult} from './components/ShareResult';

import { ThemePicker, readTheme, THEME_KEY } from './components/ThemePicker';
import { NextPuzzle } from './components/NextPuzzle';
import { nextBlankOccurrence } from './puzzles/experience';
import { PlayerHelp, firstVisit, rememberHelp } from './components/PlayerHelp';
import { nextContextHint, HINT_COOLDOWN_MS, hintWaitSeconds } from './puzzles/hints';
import type { ContextHint } from './puzzles/hints';
import { nextPolishContextHint } from './puzzles/polishHints';
const levels:Difficulty[]=['easy','medium','hard'];
const descriptions:Record<Difficulty,string>={
  easy:'One solved letter, letter frequency analysis, common English patterns, and contextual help.',
  medium:'One solved letter to help you get started.',
  hard:'No hints. Just you and the encrypted quotation.'
};
export default function App(){
  const [language,setLanguage]=useState(()=>{try{return readLanguage(window.localStorage);}catch{return defaultLanguage;}});
  useEffect(()=>{document.documentElement.lang=language.id;},[language]);
  function switchLanguage(next:LanguageProfile){
    try{rememberLanguage(window.localStorage,next);}catch{/* storage unavailable */}
    setLanguage(next);
  }
  // Remount language-specific state instead of reusing a session or alphabet across languages.
  return <Game key={language.id} language={language} onLanguageChange={switchLanguage}/>;
}
function Game({language,onLanguageChange}:{language:LanguageProfile;onLanguageChange:(next:LanguageProfile)=>void}){
  const profile=language.alphabet;
  const t=messages[language.id];
  const ui=interfaceCopy[language.id];
  const levelText=(template:string,level:Difficulty)=>interpolate(template,{level:t.levels[level]});
  const [help,setHelp]=useState<'help'|'about'|null>(()=>firstVisit()?'help':null);
  function closeHelp(){if(help==='help')rememberHelp();setHelp(null);}
  const [theme,setTheme]=useState(readTheme);
  useEffect(()=>{
    document.documentElement.dataset.cryptoquoteTheme=theme;
    try { localStorage.setItem(THEME_KEY,theme); } catch { /* preference remains in memory */ }
  },[theme]);
  const [daily]=useState(()=>language.resolve());
  const [restored]=useState(()=>{try{return loadSession(daily,window.localStorage,profile);}catch{return {session:freshSession(daily,profile),warning:ui.storageUnavailable};}});
  const [play,setPlay]=useState(restored.session.play);
  const [selected,setSelected]=useState(restored.session.selected);
  const [selectedIndex,setSelectedIndex]=useState<number>(()=>restored.session.selectedIndex??-1);
  const quoteRef=useRef<HTMLDivElement>(null);
  const [storageWarning,setStorageWarning]=useState(restored.warning);
  const [message,setMessage]=useState('');
  const [usage,setUsage]=useState(()=>({count:restored.session.hintCount??0,availableAt:restored.session.hintAvailableAt??0,seen:restored.session.hintSeen??[]}));
  const usageRef=useRef(usage);
  const [hintNow,setHintNow]=useState(Date.now);
  const waitSeconds=hintWaitSeconds(usage.availableAt,hintNow);
  useEffect(()=>{
    if(!waitSeconds)return;
    const tick=()=>setHintNow(Date.now());
    tick();
    const interval=window.setInterval(tick,250);
    return ()=>window.clearInterval(interval);
  },[usage.availableAt,waitSeconds>0]);
  const [coach,setCoach]=useState<{hint:ContextHint;guesses:PlayState['guesses']}|null>(null);
  const [started,setStarted]=useState(restored.session.started);
  const [pending,setPending]=useState<Difficulty|null>(null);
  const [revealed,setRevealed]=useState(restored.session.status==='revealed');
  const [confirmReveal,setConfirmReveal]=useState(false);
  const occurrences=letterOccurrences(daily.puzzle.ciphertext,profile);
  // Selection is an occurrence as well as a symbol: repeated letters share guesses, not cursor position.
  const anchor=occurrences[selectedIndex]===selected?selectedIndex:occurrences.indexOf(selected);
  function selectOccurrence(index:number,moveFocus=false){
    const letter=occurrences[index];
    if(!letter)return;
    setSelected(letter);setSelectedIndex(index);
    if(moveFocus){
      const tile=quoteRef.current?.querySelector<HTMLButtonElement>('[data-occurrence="'+index+'"]');
      tile?.focus({preventScroll:true});
      tile?.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  }
  function selectFromTracker(letter:string){
    if(letter===selected&&anchor>=0)return;
    setSelected(letter);setSelectedIndex(occurrences.indexOf(letter));
  }
  const answer=candidate(daily.puzzle.ciphertext,play.guesses,profile);
  const result=answer===null?{solved:false as const}:daily.check(answer);
  const solved=result.solved&&!revealed;
  const finished=solved||revealed;
  const blocked=pending!==null||confirmReveal;
  const assistance=daily.assistance(play.difficulty);
  const canCoach=started&&!finished&&!blocked&&!help&&play.difficulty==='easy';
  const activeHint=canCoach&&coach?.guesses===play.guesses&&coach.hint.message?coach.hint:null;
  function requestHint(){
    const now=Date.now();
    if(!canCoach||hintWaitSeconds(usageRef.current.availableAt,now)>0)return;
    const seen=usageRef.current.seen;
    const hint=(language.id==='pl'?nextPolishContextHint:nextContextHint)(daily.puzzle.ciphertext,daily.reveal().text,play.guesses,seen);
    setCoach({hint,guesses:play.guesses});
    // Preserve clue history across edits and reloads; fallback opens another review cycle.
    const next={count:usageRef.current.count+1,availableAt:now+HINT_COOLDOWN_MS,seen:hint.kind==='fallback'?[]:[...seen,hint.id].slice(-512)};
    usageRef.current=next;
    setUsage(next);setHintNow(now);
    latest.current={...latest.current,hintCount:next.count,hintAvailableAt:next.availableAt,hintSeen:next.seen};
    persist(clock.read());
  }
  const [history]=useState(()=>{try{return readHistory(window.localStorage,daily.puzzle.date,profile,language.resolve);}catch{return [];}});
  const [showStats,setShowStats]=useState(false);
  const snapshot:SavedSession={version:1,...(language.id==='pl'?{language:'pl' as const}:{}),puzzleId:daily.puzzle.id,date:daily.puzzle.date,started,play,selected,selectedIndex:anchor,status:!started?'ready':revealed?'revealed':solved?'solved':'in_progress',elapsedMs:restored.session.elapsedMs,hintCount:usage.count,hintAvailableAt:usage.availableAt,hintSeen:usage.seen};
  // Timer callbacks checkpoint the latest state, not the render that first installed the clock.
  const latest=useRef(snapshot);
  function persist(ms:number){
    latest.current={...latest.current,elapsedMs:ms};
    let ok=false;
    try {ok=saveSession(daily,window.localStorage,latest.current,profile);}catch{/* storage getter may throw */}
    if(!ok)setStorageWarning(ui.storageUnavailable);
  }
  const clock=useActiveClock(restored.session.elapsedMs,started&&!finished&&!help&&!blocked,persist);
  useEffect(()=>{
    latest.current={...snapshot,elapsedMs:clock.read()};
    persist(latest.current.elapsedMs);
  },[daily,play,selected,selectedIndex,started,solved,revealed,usage]);
  function update(next:PlayState){setCoach(null);setPlay(next);setStarted(true);setMessage('');}
  function enter(value:string){
    if(!started||blocked||finished||!selected||help||anchor<0)return;
    const outcome=assign(play,selected,value,profile);
    setMessage(outcome.errorCode==='invalid'?ui.invalidLetter:outcome.errorCode==='locked'?ui.lockedLetter:outcome.errorCode==='self'?ui.selfLetter:outcome.errorCode==='conflict'?interpolate(ui.conflict,{plain:value,encrypted:outcome.conflict??''}):'');
    if(outcome.state!==play){
      setCoach(null);setPlay(outcome.state);setStarted(true);
      if(value){
        const next=nextBlankOccurrence(occurrences,anchor,outcome.state.guesses);
        if(next!==undefined)selectOccurrence(next,true);
      }
    }
  }
  function key(event:KeyboardEvent<HTMLElement>){
    if(help||!started||blocked||(event.target as HTMLElement).closest('.header-controls,footer,.player-help,.theme-picker,.levels,.difficulty-confirm,.stats-toggle,.statistics,.reveal-confirm,.share-result,.next-puzzle,.hint-coach')||finished||!selected||anchor<0)return;
    const action=puzzleKeyAction({key:event.key,altKey:event.altKey,ctrlKey:event.ctrlKey,metaKey:event.metaKey,isComposing:event.nativeEvent.isComposing,getModifierState:key=>event.getModifierState(key)},profile);
    if(!action)return;
    event.preventDefault();
    if(action.kind==='letter')enter(action.letter);
    else if(action.kind==='clear')enter('');
    else {
      const next=(anchor+action.direction+occurrences.length)%occurrences.length;
      if(next>=0)selectOccurrence(next,true);
    }
  }
  function choose(level:Difficulty){
    if(finished||blocked||level===play.difficulty)return;
    if(!started){setPlay(newPlay(level,[]));setMessage('');return;}
    if(levels.indexOf(level)>levels.indexOf(play.difficulty)){setMessage(ui.harder);return;}
    setPending(level);
  }
  function confirmDifficulty(){
    if(!pending)return;
    update(changeDifficulty(play,pending,daily.assistance(pending).preSolved));
    setPending(null);
    setMessage(ui.reduced);
  }
  let tileIndex=0;
  return <main className="shell" onKeyDown={key}>
    <header className="site-header"><div><p className="eyebrow">{ui.eyebrow}</p><div className="brand-wordmark"><h1>Cryptoquote</h1><div className="brand-ornament" aria-hidden="true"><span/></div></div>{language.id==='pl'&&<p role="status">{t.preview}</p>}<p className="subtitle">{t.subtitle}</p></div><div className="header-controls">{languages.length>1&&<label className="language-picker"><span className="utility-label">{t.language}</span><select aria-label={t.language} value={language.id} onChange={event=>{const next=languages.find(p=>p.id===event.target.value);if(next&&next!==language){persist(clock.read());onLanguageChange(next);}}}>{languages.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</select></label>}<button className="help-toggle" onClick={()=>setHelp('help')}>{t.help}</button><ThemePicker language={language.id} theme={theme} onChange={setTheme}/><button className="stats-toggle" aria-expanded={showStats} onClick={()=>setShowStats(v=>!v)}>{t.statistics}</button></div></header>
    {finished&&<NextPuzzle language={language.id} date={daily.puzzle.date}/>}
    {storageWarning&&<p className="storage-warning" role="status">{storageWarning===interfaceCopy.en.storageCorrupt?ui.storageCorrupt:storageWarning===interfaceCopy.en.storageUnavailable?ui.storageUnavailable:storageWarning}</p>}
    {showStats&&<Statistics profile={profile} records={[...history,{...snapshot,elapsedMs:clock.display}]} today={daily.puzzle.date}/>}
    <div className="workspace"><section className="panel game" aria-labelledby="puzzle-title">
      <div className="puzzle-top"><div><h2 id="puzzle-title">{t.daily}</h2><p>{daily.puzzle.date} · UTC</p>{started&&<p className="timer" aria-label={t.timer}>{formatTime(clock.display)}</p>}</div><div className="levels" role="group" aria-label={t.difficulty}>{levels.map(level=><button key={level} aria-pressed={play.difficulty===level} disabled={finished||blocked||(started&&levels.indexOf(level)>levels.indexOf(play.difficulty))} onClick={()=>choose(level)}>{t.levels[level]}</button>)}</div></div>
      <p className="difficulty-description">{language.id==='en'?descriptions[play.difficulty]:t.difficultyDescriptions[play.difficulty]}</p>
      <p className="difficulty-lock">{started?ui.locked:ui.unlocked}</p>
      {!started?<div className="start-panel"><div className="brand-ornament" aria-hidden="true"><span/></div><h3>{t.ready}</h3><p>{t.startDescription}</p><button className="primary-action" onClick={()=>{setPlay(newPlay(play.difficulty,daily.assistance(play.difficulty).preSolved));setStarted(true);}}>{t.start}</button></div>:<>
      {pending&&<section className="difficulty-confirm" aria-label={ui.reduceLabel}><h3>{levelText(ui.reduceTitle,pending)}</h3><p>{levelText(ui.reduceBody,pending)}</p><div className="actions"><button onClick={()=>setPending(null)}>{ui.cancel}</button><button className="primary-action" onClick={confirmDifficulty}>{levelText(ui.switchLevel,pending)}</button></div></section>}
      {confirmReveal&&<section className="difficulty-confirm reveal-confirm" aria-label={ui.revealLabel}><h3>{ui.revealTitle}</h3><p>{ui.revealBody}</p><div className="actions"><button onClick={()=>setConfirmReveal(false)}>{ui.cancel}</button><button onClick={()=>{setRevealed(true);setConfirmReveal(false);setMessage('');}}>{ui.revealAnswer}</button></div></section>}
      <div inert={blocked}>
      {!revealed&&<><p id="instructions">{t.instructions}</p>
      {play.difficulty==='easy'&&!finished&&<section className="hint-coach" aria-label={ui.coachLabel}><div className="hint-controls"><button type="button" aria-label={ui.stuck} aria-describedby="hint-availability" disabled={!canCoach||waitSeconds>0} onClick={requestHint}>{waitSeconds>0?interpolate(ui.nextClue,{seconds:String(waitSeconds)}):ui.stuck}</button><small id="hint-availability">{interpolate(ui.requested,{count:String(usage.count)})}{waitSeconds>0?interpolate(ui.wait,{seconds:String(waitSeconds)}):ui.coachReady}</small></div><div role="status" aria-live="polite" className="hint-message">{activeHint?<><strong>{activeHint.kind==='fallback'?ui.tryAnother:ui.tryClue}</strong><p>{activeHint.message}</p></>:<p>{ui.coachIntro}</p>}</div>{activeHint&&<button type="button" className="hint-dismiss" onClick={()=>setCoach(current=>current?{...current,hint:{...current.hint,message:'',letters:[],wordIndex:undefined}}:null)} aria-label={ui.dismissClue}>×</button>}</section>}
      {solved&&<div className="completion-banner" role="status">{ui.solved} · {levelText(ui.completionDifficulty,play.easiest)}</div>}
      <div ref={quoteRef} className="quotation" role="group" aria-label={t.quotation}>
        {normalizeText(daily.puzzle.ciphertext,profile).split(/(\s+)/).map((word,i)=>/^\s+$/.test(word)?null:<span className={'word'+(activeHint?.wordIndex===i?' hint-word':'')} key={i}>{[...word].map((c,j)=>{
          const encrypted=foldLetter(c,profile);if(encrypted===undefined)return <span className="punct" key={j}>{c}</span>;
          const occurrence=tileIndex++;
          const locked=play.locked.some(h=>h.encrypted===encrypted);
          return <button key={j} data-occurrence={occurrence} className={'tile'+(anchor===occurrence?' cursor':'')+(selected===encrypted?' selected':'')+(locked?' locked':'')+(activeHint?.wordIndex===undefined&&activeHint?.letters.includes(encrypted)?' hint-letter':'')} aria-label={t.encrypted+encrypted+t.guess+(play.guesses[encrypted]??t.blank)+(locked?t.hint:'')} aria-description={activeHint?.wordIndex===i||activeHint?.wordIndex===undefined&&activeHint?.letters.includes(encrypted)?ui.clueReference:undefined} aria-pressed={selected===encrypted} onFocus={()=>selectOccurrence(occurrence)} onClick={()=>selectOccurrence(occurrence)}><span className="guess">{play.guesses[encrypted]??'_'}</span><span className="encrypted">{encrypted}</span></button>;
        })}</span>)}
      </div>
      <div className="actions"><button disabled={finished||!play.past.length} onClick={()=>update(undo(play))}>{t.undo}</button><button disabled={finished||!play.future.length} onClick={()=>update(redo(play))}>{t.redo}</button><button disabled={finished} onClick={()=>{update(reset(play));setSelected('');setSelectedIndex(-1);}}>{t.reset}</button>{!finished&&<button className="reveal-action" onClick={()=>setConfirmReveal(true)}>{ui.revealSolution}</button>}</div>
      <p role="status" className="feedback">{message||(!solved&&answer!==null?t.incorrect:selected?t.selected+selected:t.select)}</p>
      {solved&&result.solved&&<section className="success" aria-label={ui.completed}><h2>{ui.solved}</h2><p className="literary-quote">{answer}</p><p>— {result.attribution.author}, <cite>{result.attribution.sourceTitle}</cite></p><a href={result.attribution.sourceUrl} target="_blank" rel="noreferrer">{ui.source}</a><p>{levelText(ui.completedDifficulty,play.easiest)} · {formatTime(clock.display)}</p><ShareResult theme={theme} achievement={achievement({...snapshot,elapsedMs:clock.display},summarize([...history,snapshot],daily.puzzle.date,undefined,profile).current)!}/></section>}
      {!finished&&<div className="keyboard-dock"><div className="keyboard" role="group" aria-label={t.keyboard}>{keyboardRows(profile).map(row=><div className="key-row" key={row}>{[...row].map(c=><button key={c} disabled={anchor<0} aria-label={t.enter+c} onClick={()=>enter(c)}>{c}</button>)}</div>)}<button className="erase" disabled={anchor<0} onClick={()=>enter('')}>{t.clear}</button></div></div>}
      </>}
      {revealed&&<section className="success revealed-result" aria-label={ui.revealed}><h2>{ui.revealed}</h2><p className="literary-quote">{daily.reveal().text}</p><p>— {daily.reveal().attribution.author}, <cite>{daily.reveal().attribution.sourceTitle}</cite></p><a href={daily.reveal().attribution.sourceUrl} target="_blank" rel="noreferrer">{ui.source}</a><p>{ui.revealedBody}</p></section>}
      </div></>}
    </section>
    {started&&!revealed&&<aside inert={blocked} className="tools"><section className="panel"><h2>{t.tracker}</h2><div className="tracker" role="group" aria-label={t.tracker}>{[...profile.letters].map(c=><button key={c} aria-label={t.trackerLetter+c+t.guess+(play.guesses[c]??t.blank)} aria-pressed={selected===c} className={selected===c?'selected':''} disabled={!occurrences.includes(c)} onClick={()=>selectFromTracker(c)}><span>{c}</span><strong>{play.guesses[c]??'·'}</strong></button>)}</div></section>
    {play.difficulty==='easy'&&<section className="panel"><h2>{t.analysis}</h2><div className="frequency">{assistance.frequency.map(f=><span key={f.letter}>{f.letter}: {f.count}</span>)}</div><ul>{assistance.patterns.map(p=><li key={p}>{p}</li>)}</ul></section>}
    </aside>}</div>
    <footer><nav aria-label={ui.links}><button onClick={()=>setHelp('about')}>{ui.about}</button><a href="/">{ui.built}</a></nav><p>{ui.footer}</p></footer>
    {help&&<PlayerHelp language={language.id} kind={help} onClose={closeHelp}/>}
  </main>;
}
