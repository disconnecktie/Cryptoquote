import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('cryptoquote:help:v1','seen'));
});
test('standard advancement starts at the actual repeated occurrence and persists selection',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('cryptoquote:advance:v1','off'));
 await page.goto('/cryptoquote/');
 await page.getByRole('button',{name:'Start puzzle',exact:true}).click();
 await expect(page.getByRole('checkbox',{name:'Automatically advance to the next blank letter'})).toHaveCount(0);
 const quote=page.getByRole('group',{name:'Encrypted quotation'});
 const tiles=quote.getByRole('button');
 const labels=await tiles.evaluateAll(els=>els.map(el=>el.getAttribute('aria-label')!.match(/^Encrypted ([A-Z])/)![1]!));
 const index=labels.findIndex((c,i)=>i>0&&labels.indexOf(c)<i&&labels.slice(i+1).some(x=>x!==c));
 expect(index).toBeGreaterThan(0);
 const encrypted=labels[index]!;
 const tile=tiles.nth(index);
 await tile.click();
 await page.keyboard.press(encrypted);
 await expect(tile).toBeFocused();
 await expect(tile).toHaveAttribute('aria-pressed','true');
 const plain=encrypted==='A'?'B':'A';
 await page.keyboard.press(plain);
 const next=labels.findIndex((c,i)=>i>index&&c!==encrypted);
 const selected=tiles.nth(next);
 await expect(selected).toBeFocused();
 await expect(selected).toHaveClass(/cursor/);
 await expect(tile).toHaveAttribute('aria-pressed','false');
 const label=await selected.getAttribute('aria-label');
 await page.getByRole('button',{name:'Clear',exact:true}).click();
 await expect(selected).toHaveClass(/cursor/);
 await expect(selected).toHaveAttribute('aria-label',label!);
 await page.reload();
 await expect(selected).toHaveClass(/cursor/);
 await expect(selected).toHaveAttribute('aria-label',label!);
 // A deliberately selected filled letter remains editable.
 await tile.click();
 await page.getByRole('button',{name:'Clear',exact:true}).click();
 await expect(tile).toHaveClass(/cursor/);
 await expect(tile).toHaveAttribute('aria-label','Encrypted '+encrypted+', guess blank');
});
test('countdown after reveal and pause during confirmations',async({page})=>{
 await page.goto('/cryptoquote/');
 await page.getByRole('button',{name:'Start puzzle',exact:true}).click();
 await page.bringToFront();
 const elapsed=page.locator('[aria-label="Active solving time"]');
 await expect.poll(()=>elapsed.textContent()).not.toBe('00:00');
 for(const name of ['easy','Reveal solution']){
  await page.getByRole('button',{name,exact:true}).click();
  const paused=await elapsed.textContent();
  await page.waitForTimeout(1200);
  await expect(elapsed).toHaveText(paused!);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
 }
 await page.getByRole('button',{name:'Reveal solution',exact:true}).click();
 await page.getByRole('button',{name:'Reveal answer',exact:true}).click();
 await expect(page.getByRole('region',{name:'Next daily puzzle'})).toBeVisible();
 await expect(page.getByLabel('Time until next puzzle')).toHaveText(/^\d{2}:\d{2}:\d{2}$/);
 await page.reload();
 const countdown=page.getByRole('region',{name:'Next daily puzzle'});
 await expect(countdown).toBeVisible();
 expect(await countdown.evaluate(el=>!!(el.compareDocumentPosition(document.querySelector('.workspace')!)&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
});
test('built assets, manifest scope and version are correct',async({page,request})=>{
 await page.goto('/cryptoquote/');
 await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://telaryn.app/cryptoquote/social-card.png');
 const manifest=await (await request.get('/cryptoquote/manifest.webmanifest')).json();
 expect(manifest.scope).toBe('/cryptoquote/');
 expect(manifest.start_url).toBe('/cryptoquote/');
 for(const [name,w,h] of [['social-card.png',1200,630],['icon-192.png',192,192],['icon-512.png',512,512]] as const){
  const response=await request.get('/cryptoquote/'+name);
  expect(response.ok()).toBe(true);
  const data=await response.body();
  expect(data.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(data.readUInt32BE(16)).toBe(w);
  expect(data.readUInt32BE(20)).toBe(h);
  const dimensions=await page.evaluate(async(url)=>{
   const img=new Image();img.src=url;await img.decode();return [img.naturalWidth,img.naturalHeight];
  },'/cryptoquote/'+name);
  expect(dimensions).toEqual([w,h]);
 }
 expect((await request.get('/cryptoquote/favicon.svg')).ok()).toBe(true);
 await page.getByRole('button',{name:'About',exact:true}).click();
 await expect(page.getByRole('dialog').getByText('Version 1.1.2',{exact:true})).toBeVisible();
});
