import {test,expect} from '@playwright/test';
import {foldLetter,POLISH_ALPHABET} from '../../src/engine';
test('Polish solve exports localized story and feed PNGs',async({page})=>{
 await page.setViewportSize({width:375,height:667});
 await page.addInitScript(()=>{localStorage.setItem('cryptoquote:help:v1','seen');localStorage.setItem('cryptoquote:language:v1','pl');});
 await page.goto('http://127.0.0.1:4174/cryptoquote/');
 const date=await page.locator('.puzzle-top p').first().textContent();
 // Read the visible encrypted letters and use the known synthetic fixture,
 // rather than depending on Vite's import.meta.env in the Node test runner.
 const plain='Zażółć gęślą jaźń! Łódź, źródło i ścieżka.';
 const letters=[...plain].map(c=>foldLetter(c,POLISH_ALPHABET)).filter(c=>c!==undefined);
 await page.getByRole('button',{name:'Rozpocznij zagadkę',exact:true}).click();
 const tiles=page.getByRole('group',{name:'Zaszyfrowany cytat'}).getByRole('button');
 const labels=await tiles.evaluateAll(els=>els.map(el=>el.getAttribute('aria-label')!));
 expect(labels.length).toBe(letters.length);
 const used=new Set<string>();
 for(let i=0;i<labels.length;i++){
  const c=labels[i]!.match(/^Zaszyfrowana litera (.),/)![1]!;
  if(used.has(c))continue;used.add(c);
  await tiles.nth(i).click();
  await page.getByRole('button',{name:'Wpisz '+letters[i],exact:true}).click();
 }
 await page.getByRole('button',{name:'Udostępnij wynik',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Udostępnij swoje osiągnięcie'});
 const img=dialog.getByRole('img',{name:'Podgląd karty osiągnięcia Cryptoquote'});
 for(const [name,height,format] of [['Relacja · 9:16',1920,'story'],['Post · 4:5',1350,'feed']] as const){
  await dialog.getByRole('button',{name,exact:true}).click();
  await expect.poll(async()=>img.evaluate(el=>[(el as HTMLImageElement).naturalWidth,(el as HTMLImageElement).naturalHeight])).toEqual([1080,height]);
  const download=dialog.getByRole('link',{name:'Pobierz PNG'});
  await expect(download).toHaveAttribute('download','cryptoquote-pl-'+date!.slice(0,10)+'-'+format+'.png');
  expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
 }
 await page.keyboard.press('Escape');
 await expect(dialog).toHaveCount(0);
});
