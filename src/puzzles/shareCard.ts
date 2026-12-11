import type {SavedSession} from './storage';
import type {Difficulty} from './daily';
import type {Theme} from '../components/ThemePicker';
import {formatTime} from './statistics';
import {shareCopy,streakLabel} from '../localization/shareCopy';
import type {LanguageId} from '../localization/languages';

export type CardFormat = 'story' | 'feed';
export interface Achievement {
 readonly language?:LanguageId;
 readonly date:string;
 readonly difficulty:Difficulty;
 readonly status:'solved';
 readonly elapsedMs:number;
 readonly streak:number;
}
export const CARD_DIMENSIONS = {story:{width:1080,height:1920},feed:{width:1080,height:1350}} as const;
export const CARD_URL='telaryn.app/cryptoquote/';
export function achievement(session:SavedSession,streak:number):Achievement|null {
 if(!session.started||session.status!=='solved')return null;
 return {...(session.language==='pl'?{language:'pl' as const}:{}),date:session.date,difficulty:session.play.easiest,status:'solved',
  elapsedMs:Number.isSafeInteger(session.elapsedMs)&&session.elapsedMs>0?session.elapsedMs:0,
  streak:Number.isSafeInteger(streak)&&streak>0?streak:0};
}
// Match functional CSS theme colors while keeping the literary ornament independent.
const palettes={
 dark:{bg:'#11171d',end:'#203b3b',panel:'#19232c',ink:'#e8edf1',muted:'#b5c3cd',accent:'#a4c9c2',tile:'#28594f',tileInk:'#e8edf1',line:'#526571',ornament:'#d3b480'},
 light:{bg:'#e9edf2',end:'#d6e4f4',panel:'#ffffff',ink:'#1d232b',muted:'#5f6874',accent:'#235b9b',tile:'#235b9b',tileInk:'#ffffff',line:'#a1acba',ornament:'#927342'},
 kruszynko:{bg:'#fff7fa',end:'#f3dce7',panel:'#fff7fb',ink:'#39212d',muted:'#79475f',accent:'#8b3e65',tile:'#8b3e65',tileInk:'#ffffff',line:'#d59ab6',ornament:'#aa6183'}
} as const;
/** Allowlisted achievement fields only: no quotation, author, guesses or ciphertext enter the renderer. */
export function cardLabels(result:Achievement){
 const language=result.language==='pl'?'pl':'en',copy=shareCopy[language];
 return {date:result.date+' · UTC',difficulty:copy.levels[result.difficulty],state:copy.state,
 time:result.elapsedMs>0?formatTime(result.elapsedMs):copy.unknownTime,
 streak:streakLabel(result.streak,language),url:CARD_URL};
}
export function drawCard(canvas:HTMLCanvasElement,result:Achievement,format:CardFormat,theme:Theme):void{
 const {width,height}=CARD_DIMENSIONS[format];canvas.width=width;canvas.height=height;
 const context=canvas.getContext('2d');if(!context)throw new Error('Image rendering unavailable');
 const ctx:CanvasRenderingContext2D=context;
 const p=palettes[theme],labels=cardLabels(result),copy=shareCopy[result.language==='pl'?'pl':'en'];
 const gradient=ctx.createLinearGradient(0,0,width,height);gradient.addColorStop(0,p.bg);gradient.addColorStop(1,p.end);
 ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
 const story=format==='story';
 // Keep story content away from the top/bottom platform overlay areas.
 const top=story?260:92;
 const center=width/2;
 function text(value:string,x:number,y:number,size:number,color:string,weight=500,max=900,serif=false){
  ctx.font=weight+' '+size+'px '+(serif?'Georgia, Times New Roman, serif':'system-ui, sans-serif');ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(value,x,y,max);
 }
 function panel(x:number,y:number,w:number,h:number,fill:string,stroke:string,r=20){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();
 }
 ctx.strokeStyle=p.line;ctx.lineWidth=2;ctx.strokeRect(45,45,width-90,height-90);
 text(copy.eyebrow,center,top,30,p.accent,650);
 text('Cryptoquote',center,top+108,102,p.ink,600,900,true);
 text(labels.date,center,top+185,35,p.muted);
 function ornament(y:number){
  ctx.strokeStyle=p.ornament;ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(center-94,y);ctx.lineTo(center-16,y);ctx.moveTo(center+16,y);ctx.lineTo(center+94,y);ctx.stroke();
  ctx.beginPath();ctx.moveTo(center,y-8);ctx.lineTo(center+8,y);ctx.lineTo(center,y+8);ctx.lineTo(center-8,y);ctx.closePath();ctx.fillStyle=p.ornament;ctx.fill();
 }
 ornament(top+220);
 const tiles=copy.tiles;
 for(let i=0;i<tiles.length;i++){
  const x=114+i*144;panel(x,top+251,132,148,p.tile,p.accent,14);
  text(tiles[i]!,x+66,top+325,77,p.tileInk,750);
 }
 text(labels.state,center,top+465,32,p.accent,700);
 const metricsY=top+531;
 panel(110,metricsY,410,238,p.panel,p.line);panel(560,metricsY,410,238,p.panel,p.line);
 text(copy.difficulty,315,metricsY+53,29,p.muted,600);
 text(labels.difficulty,315,metricsY+149,72,p.accent,750,350);
 text(copy.solveTime,765,metricsY+53,29,p.muted,600);
 text(labels.time,765,metricsY+149,result.elapsedMs>0?76:44,p.ink,750,350);
 if(labels.streak)text(labels.streak,center,top+850,52,p.accent,750);
 const footer=story?top+1080:top+985;
 ctx.beginPath();ctx.moveTo(200,footer-90);ctx.lineTo(880,footer-90);ctx.strokeStyle=p.line;ctx.stroke();
 ornament(footer-48);
 text(copy.challenge,center,footer,52,p.ink,600,900,true);
 text(copy.daily,center,footer+67,34,p.muted);
 panel(122,footer+115,836,94,p.tile,p.accent,18);
 text(labels.url,center,footer+162,40,p.tileInk,650);
}
export async function makeCard(result:Achievement,format:CardFormat,theme:Theme):Promise<File>{
 const canvas=document.createElement('canvas');drawCard(canvas,result,format,theme);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('PNG export unavailable')),'image/png'));
 return new File([blob],'cryptoquote-'+(result.language==='pl'?'pl-':'')+result.date+'-'+format+'.png',{type:'image/png'});
}
