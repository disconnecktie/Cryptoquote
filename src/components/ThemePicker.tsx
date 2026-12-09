import {interfaceCopy,interpolate} from '../localization/interfaceCopy';
import type {LanguageId} from '../localization/languages';
export type Theme = 'light' | 'dark' | 'kruszynko';
export const THEME_KEY = 'cryptoquote-theme';
export function readTheme(): Theme {
  try {
    const value=localStorage.getItem(THEME_KEY);
    if(value==='light'||value==='dark'||value==='kruszynko') return value;
  } catch { /* storage unavailable */ }
  return 'dark';
}
const options:readonly {id:Theme;label:string}[]=[{id:'light',label:'Light'},{id:'dark',label:'Dark'},{id:'kruszynko',label:'Kruszynko'}];
export function ThemePicker({theme,onChange,language='en'}:{theme:Theme;onChange:(theme:Theme)=>void;language?:LanguageId}){
  const t=interfaceCopy[language];
  return <div className="theme-picker" role="group" aria-label={t.themeGroup}>
    {options.map(({id})=><button key={id} type="button" title={t[id]} aria-label={interpolate(t.themeLabel,{theme:t[id]})} aria-pressed={theme===id} onClick={()=>onChange(id)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {id==='light'?<><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/></>:id==='dark'?<path d="M20.9 13.3A9 9 0 0 1 10.7 3.1 9 9 0 1 0 20.9 13.3Z"/>:<><path d="M4 21V11a8 8 0 0 1 16 0v10l-4-3-4 3-4-3-4 3Z"/><path d="M9 10h.01M15 10h.01" strokeWidth="3"/></>}
      </svg>
    </button>)}
  </div>;
}
