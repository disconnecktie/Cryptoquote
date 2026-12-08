import {test,expect} from '@playwright/test';
import type {Page} from '@playwright/test';
import {createDailyPuzzle} from '../../src/puzzles/daily';
test.beforeEach(async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('cryptoquote:help:v1','seen'));
});
async function solve(page:Page){
 await page.goto('/cryptoquote/');
 const date=(await page.locator('.puzzle-top p').first().textContent())!.slice(0,10);
 const daily=createDailyPuzzle(date);
 const cipher=daily.puzzle.ciphertext.toUpperCase(),plain=daily.reveal().text.toUpperCase();
 await page.getByRole('button',{name:'Start puzzle',exact:true}).click();
 const used=new Set<string>();
 for(let i=0;i<cipher.length;i++){
  const c=cipher[i]!,p=plain[i]!;
  if(!/^[A-Z]$/.test(c)||used.has(c))continue;
  used.add(c);
  await page.getByRole('group',{name:'Encrypted quotation'}).getByRole('button',{name:'Encrypted '+c+', guess blank',exact:true}).first().click();
  await page.keyboard.press(p);
 }
 await expect(page.getByRole('region',{name:'Puzzle completed'})).toBeVisible();
}
test('preview PNG dimensions, theme colors and download fallback',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false}));
 await solve(page);
 for(const theme of ['Dark','Light','Kruszynko']){
  await page.getByRole('button',{name:theme+' theme'}).click();
  await page.getByRole('button',{name:'Share result'}).click();
  const dialog=page.getByRole('dialog',{name:'Share your achievement'});
  const image=dialog.getByRole('img');
  for(const [format,height] of [['Story',1920],['Feed',1350]] as const){
   await dialog.getByRole('button',{name:new RegExp('^'+format)}).click();
   await expect.poll(async()=>image.evaluate(async(img:HTMLImageElement)=>{
    await img.decode();return [img.naturalWidth,img.naturalHeight];
   })).toEqual([1080,height]);
   const pixel=await image.evaluate((img:HTMLImageElement)=>{
    const c=document.createElement('canvas');c.width=1;c.height=1;const ctx=c.getContext('2d')!;
    ctx.drawImage(img,0,0,1,1,0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data);
   });
   const expected=theme==='Dark'?[17,23,29]:theme==='Light'?[233,237,242]:[255,247,250];
   // Gradient rasterization may round a color channel by one unit.
   expect(pixel[3]).toBe(255);
   expected.forEach((channel,index)=>expect(Math.abs(pixel[index]!-channel)).toBeLessThanOrEqual(2));
   await expect(dialog.getByRole('button',{name:'Share image',exact:true})).toHaveCount(0);
   await expect(dialog.getByRole('link',{name:'Download PNG'})).toHaveAttribute('download',new RegExp('cryptoquote-.*-'+format.toLowerCase()+'\\.png'));
  }
  const downloadPromise=page.waitForEvent('download');
  await dialog.getByRole('link',{name:'Download PNG'}).click();
  expect((await downloadPromise).suggestedFilename()).toMatch(/-feed\.png$/);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Share result'})).toBeFocused();
 }
 await expect(page.getByRole('button',{name:'Copy result',exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Share result',exact:true})).toHaveCount(1);
});
test('native file share receives PNG and cancellation is harmless',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'canShare',{configurable:true,value:(data:ShareData)=>!!data.files?.length});
  Object.defineProperty(navigator,'share',{configurable:true,value:async(data:ShareData)=>{
   const f=data.files![0]!;sessionStorage.setItem('card-share',JSON.stringify({keys:Object.keys(data),name:f.name,type:f.type,size:f.size}));
   throw new DOMException('Cancelled','AbortError');
  }});
 });
 await solve(page);
 await page.getByRole('button',{name:'Share result'}).click();
 await page.getByRole('button',{name:'Share image',exact:true}).click();
 const data=JSON.parse((await page.evaluate(()=>sessionStorage.getItem('card-share')))!);
 expect(data).toMatchObject({keys:['files'],type:'image/png'});
 expect(data.name).toMatch(/-story\.png$/);expect(data.size).toBeGreaterThan(1000);
 await expect(page.getByRole('button',{name:'Share image',exact:true})).toBeEnabled();
 await expect(page.getByRole('link',{name:'Download PNG'})).toBeVisible();
 await expect(page.getByText('Image sharing unavailable.',{exact:false})).toHaveCount(0);
});
test('unfinished and revealed attempts cannot generate cards',async({page})=>{
 await page.goto('/cryptoquote/');
 await expect(page.getByRole('button',{name:'Share result'})).toHaveCount(0);
 await page.getByRole('button',{name:'Start puzzle',exact:true}).click();
 await expect(page.getByRole('button',{name:'Share result'})).toHaveCount(0);
 await page.getByRole('button',{name:'Reveal solution',exact:true}).click();
 await page.getByRole('button',{name:'Reveal answer',exact:true}).click();
 await expect(page.getByRole('button',{name:'Share result'})).toHaveCount(0);
});
