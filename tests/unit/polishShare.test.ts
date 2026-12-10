import {describe,it,expect} from 'vitest';
import {achievement,cardLabels,drawCard,CARD_DIMENSIONS} from '../../src/puzzles/shareCard';
import {resultText} from '../../src/puzzles/share';
import {freshSession,type SavedSession} from '../../src/puzzles/storage';
import {createDailyPuzzle} from '../../src/puzzles/daily';
import {POLISH_ALPHABET} from '../../src/engine';
const solved:SavedSession={...freshSession(createDailyPuzzle('2027-01-01'),POLISH_ALPHABET),started:true,status:'solved',elapsedMs:272000};
describe('Polish achievement sharing',()=>{
 it('projects only allowlisted metrics and language',()=>{
  const result=achievement(solved,3)!;
  expect(result).toEqual({language:'pl',date:'2027-01-01',difficulty:'hard',status:'solved',elapsedMs:272000,streak:3});
  expect(cardLabels(result)).toEqual({date:'2027-01-01 · UTC',difficulty:'TRUDNY',state:'ZAGADKA ROZWIĄZANA',time:'04:32',streak:'SERIA: 3 DNI',url:'telaryn.app/cryptoquote/'});
  expect(achievement({...solved,status:'revealed'},3)).toBeNull();
 });
 it('localizes difficulty, singular and plural streaks, and missing time',()=>{
  for(const [difficulty,label] of [['easy','ŁATWY'],['medium','ŚREDNI'],['hard','TRUDNY']] as const){
   const state={...solved,play:{...solved.play,difficulty,easiest:difficulty},elapsedMs:0};
   expect(cardLabels(achievement(state,1)!)).toMatchObject({difficulty:label,time:'Brak pomiaru',streak:'SERIA: 1 DZIEŃ'});
   expect(cardLabels(achievement(state,0)!).streak).toBe('');
  }
 });
 it('localizes optional result text without revealing puzzle content',()=>{
  expect(resultText(solved,3)).toBe('🧩 Cryptoquote · 2027-01-01 (UTC)\n✓ Rozwiązano · TRUDNY · 04:32\n🔥 SERIA: 3 DNI\nhttps://telaryn.app/cryptoquote/');
  expect(resultText({...solved,status:'revealed'},3)).toBeNull();
 });
 it('draws localized labels and six tiles in every format and theme',()=>{
  for(const format of ['story','feed'] as const)for(const theme of ['dark','light','kruszynko'] as const){
   const strings:string[]=[];
   const noop=()=>{};
   const context={createLinearGradient:()=>({addColorStop:noop}),fillRect:noop,beginPath:noop,closePath:noop,roundRect:noop,fill:noop,stroke:noop,strokeRect:noop,moveTo:noop,lineTo:noop,fillText:(value:string)=>strings.push(value)};
   const canvas={width:0,height:0,getContext:()=>context} as unknown as HTMLCanvasElement;
   drawCard(canvas,achievement(solved,3)!,format,theme);
   expect([canvas.width,canvas.height]).toEqual([CARD_DIMENSIONS[format].width,CARD_DIMENSIONS[format].height]);
   expect(strings.slice(3,9)).toEqual([... 'SUKCES']);
   expect(strings).toEqual(expect.arrayContaining(['ZAGADKA ROZWIĄZANA','POZIOM TRUDNOŚCI','CZAS ROZWIĄZYWANIA','SERIA: 3 DNI']));
   expect(strings).not.toContain('CHALLENGE COMPLETED');
  }
 });
});
