import {shareCopy} from '../localization/shareCopy';
import {useState} from 'react';
import {AchievementCard} from './AchievementCard';
import type {Achievement} from '../puzzles/shareCard';
import type {Theme} from './ThemePicker';
export function ShareResult({achievement,theme}:{achievement:Achievement;theme:Theme}){
 const [preview,setPreview]=useState(false);
 return <div className="share-result">
  <div className="actions"><button className="primary-action" onClick={()=>setPreview(true)}>{shareCopy[achievement.language??'en'].shareResult}</button></div>
  {preview&&<AchievementCard result={achievement} theme={theme} onClose={()=>setPreview(false)}/>}
 </div>;
}
