import {createDailyPuzzle} from '../../src/puzzles/daily';
import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('cryptoquote:help:v1','seen'));
});
test('built daily game loads and supports keyboard and touch controls',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/cryptoquote/');
  await expect(page.getByRole('heading',{name:'Cryptoquote',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Daily puzzle'})).toBeVisible();
  await page.getByRole('button',{name:'Start puzzle',exact:true}).click();
  const tile=page.getByRole('group',{name:'Encrypted quotation'}).getByRole('button').first();
  const label=await tile.getAttribute('aria-label');
  const encrypted=label?.match(/^Encrypted ([A-Z]), guess blank$/)?.[1];
  if (!encrypted) throw new Error('Unexpected initial tile label: '+label);
  const plain=encrypted==='A'?'B':'A';
  await tile.click();await page.keyboard.press(plain);
  await expect(tile).toHaveAttribute('aria-label','Encrypted '+encrypted+', guess '+plain);
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect(tile).toHaveAttribute('aria-label','Encrypted '+encrypted+', guess blank');
  await page.getByRole('button',{name:'Redo',exact:true}).click();
  await expect(tile).toHaveAttribute('aria-label','Encrypted '+encrypted+', guess '+plain);
  await page.getByRole('button',{name:'Clear',exact:true}).click();
  await expect(tile).toHaveAttribute('aria-label','Encrypted '+encrypted+', guess blank');
  expect(errors).toEqual([]);
});
test('mobile layout and easy assistance',async({page})=>{
  await page.setViewportSize({width:375,height:667});await page.goto('/cryptoquote/');
  await page.getByRole('button',{name:'easy',exact:true}).click();
  await page.getByRole('button',{name:'Start puzzle',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Letter analysis'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('compact layout at small and wide viewports',async({page})=>{
  for(const width of [320,393,768,1366,1920]){
    await page.setViewportSize({width,height:852});await page.goto('/cryptoquote/');
    const start=page.getByRole('button',{name:'Start puzzle',exact:true});
    if(await start.isVisible())await start.click();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await expect(page.getByRole('group',{name:'On-screen keyboard'}).getByRole('button',{name:'Enter Q',exact:true})).toBeVisible();
  }
});

test('difficulty has exactly one selected button after selection and reload', async ({page}) => {
  await page.goto('/cryptoquote/');
  const levels = page.getByRole('group', {name:'Difficulty'});
  const selected = levels.locator('button[aria-pressed="true"]');
  await expect(selected).toHaveCount(1);
  await expect(selected).toHaveText('hard');
  await levels.getByRole('button',{name:'easy',exact:true}).click();
  await expect(selected).toHaveCount(1);
  await expect(selected).toHaveText('easy');
  await page.reload();
  await expect(selected).toHaveCount(1);
  await expect(selected).toHaveText('easy');
  await levels.getByRole('button',{name:'hard',exact:true}).focus();
  await expect(selected).toHaveText('easy');
  await expect(levels.getByRole('button',{name:'hard',exact:true})).toHaveAttribute('aria-pressed','false');
});

test('themes switch, persist independently, and preserve puzzle state',async({page})=>{
 await page.goto('/cryptoquote/');
 const group=page.getByRole('group',{name:'Color theme'});
 await page.getByRole('button',{name:'Start puzzle',exact:true}).click();
 const quote=page.getByRole('group',{name:'Encrypted quotation'});
 const before=await quote.textContent();
 for(const theme of ['Light','Kruszynko','Dark']){
   await group.getByRole('button',{name:theme+' theme',exact:true}).click();
   await expect(page.locator('html')).toHaveAttribute('data-cryptoquote-theme',theme.toLowerCase());
   await expect(group.locator('[aria-pressed="true"]')).toHaveCount(1);
   expect(await quote.textContent()).toBe(before);
 }
 await group.getByRole('button',{name:'Kruszynko theme'}).click();
 await page.reload();
 await expect(page.locator('html')).toHaveAttribute('data-cryptoquote-theme','kruszynko');
 await expect(group.getByRole('button',{name:'Kruszynko theme'})).toHaveAttribute('aria-pressed','true');
 await expect(page.getByRole('group',{name:'Difficulty'}).locator('[aria-pressed="true"]')).toHaveText('hard');
});

test('assistance stays hidden until start and difficulty reductions require confirmation',async({page})=>{
 await page.goto('/cryptoquote/');
 const levels=page.getByRole('group',{name:'Difficulty'});
 const easy=levels.getByRole('button',{name:'easy',exact:true});
 const hard=levels.getByRole('button',{name:'hard',exact:true});
 await easy.click();
 await expect(page.getByRole('heading',{name:'Letter analysis'})).toHaveCount(0);
 await expect(page.getByRole('group',{name:'Encrypted quotation'})).toHaveCount(0);
 await hard.click();
 await page.getByRole('button',{name:'Start puzzle',exact:true}).click();
 await easy.click();
 await expect(page.getByRole('region',{name:'Confirm difficulty reduction'})).toBeVisible();
 await page.getByRole('button',{name:'Cancel',exact:true}).click();
 await expect(hard).toHaveAttribute('aria-pressed','true');
 await easy.click();
 await page.getByRole('button',{name:'Switch to easy',exact:true}).click();
 await expect(hard).toBeDisabled();
 await expect(easy).toHaveAttribute('aria-pressed','true');
 await expect(page.getByRole('heading',{name:'Letter analysis'})).toBeVisible();
 await page.getByRole('button',{name:'Reset',exact:true}).click();
 await expect(hard).toBeDisabled();
 await expect(easy).toHaveAttribute('aria-pressed','true');
});

test('reload restores guesses, selection, undo, redo and difficulty lock',async({page})=>{
 await page.goto('/cryptoquote/');
 await page.getByRole('button',{name:'Start puzzle',exact:true}).click();
 const tile=page.getByRole('group',{name:'Encrypted quotation'}).getByRole('button').first();
 const encrypted=(await tile.getAttribute('aria-label'))?.match(/^Encrypted ([A-Z]), guess blank$/)?.[1];
 if(!encrypted)throw new Error('No encrypted letter');
 const plain=encrypted==='A'?'B':'A';
 await tile.click();await page.keyboard.press(plain);
 await expect(tile).toHaveAttribute('aria-label','Encrypted '+encrypted+', guess '+plain);
 await page.reload();
 await expect(tile).toHaveAttribute('aria-label','Encrypted '+encrypted+', guess '+plain);
 await expect(tile).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Undo',exact:true}).click();
 await page.reload();
 await page.getByRole('button',{name:'Redo',exact:true}).click();
 await expect(tile).toHaveAttribute('aria-label','Encrypted '+encrypted+', guess '+plain);
 await page.getByRole('button',{name:'medium',exact:true}).click();
 await page.getByRole('button',{name:'Switch to medium',exact:true}).click();
 await page.reload();
 await expect(page.getByRole('button',{name:'hard',exact:true})).toBeDisabled();
 await expect(page.getByRole('button',{name:'medium',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Reset',exact:true}).click();
 await page.reload();
 await expect(page.getByRole('button',{name:'hard',exact:true})).toBeDisabled();
});
test('corrupt saved data recovers without crashing',async({page})=>{
 await page.goto('/cryptoquote/');
 await page.getByRole('button',{name:'Start puzzle',exact:true}).click();
 // Inject corruption in the new document, after the old page's final
 // timer checkpoint and before React reads the saved session.
 const key=await page.evaluate(()=>Object.keys(localStorage).find(k=>k.startsWith('cryptoquote:daily:v1:')));
 if(!key)throw new Error('Missing save');
 await page.addInitScript(key=>localStorage.setItem(key,'invalid JSON'),key);
 await page.reload();
 await expect(page.getByText('Saved puzzle data could not be restored.',{exact:false})).toBeVisible();
 await expect(page.getByRole('button',{name:'Start puzzle',exact:true})).toBeVisible();
});

test('timer persists across reload and reset; statistics reflect a single started day',async({page})=>{
 await page.goto('/cryptoquote/');
 await page.getByRole('button',{name:'Start puzzle',exact:true}).click();
 await page.bringToFront();
 const elapsed=page.locator('[aria-label="Active solving time"]');
 await expect.poll(async()=>await elapsed.textContent()).not.toBe('00:00');
 await page.reload();
 await expect(elapsed).not.toHaveText('00:00');
 await page.getByRole('button',{name:'Reset',exact:true}).click();
 await expect(elapsed).not.toHaveText('00:00');
 await page.getByRole('button',{name:'Statistics',exact:true}).click();
 const stats=page.getByRole('region',{name:'Your statistics'});
 await expect(stats).toBeVisible();
 await expect(stats.locator('.stats-overview div').filter({hasText:'Started'}).locator('dd')).toHaveText('1');
 await expect(stats.locator('.stats-overview div').filter({hasText:'Solved'}).locator('dd')).toHaveText('0');
});

test('timer pauses on blur and resumes on focus',async({page})=>{
 await page.goto('/cryptoquote/');
 await page.getByRole('button',{name:'Start puzzle',exact:true}).click();
 await page.bringToFront();
 const elapsed=page.locator('[aria-label="Active solving time"]');
 await expect.poll(async()=>await elapsed.textContent()).not.toBe('00:00');
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 const paused=await elapsed.textContent();
 await page.waitForTimeout(1200);
 await expect(elapsed).toHaveText(paused!);
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await expect.poll(async()=>await elapsed.textContent()).not.toBe(paused);
});

test('reveal requires confirmation and permanently ends the daily attempt',async({page})=>{
 await page.goto('/cryptoquote/');
 await page.getByRole('button',{name:'Start puzzle',exact:true}).click();
 await page.getByRole('button',{name:'Reveal solution',exact:true}).click();
 await page.getByRole('button',{name:'Cancel',exact:true}).click();
 await expect(page.getByRole('group',{name:'Encrypted quotation'})).toBeVisible();
 await page.getByRole('button',{name:'Reveal solution',exact:true}).click();
 await page.getByRole('button',{name:'Reveal answer',exact:true}).click();
 await expect(page.getByRole('region',{name:'Solution revealed'})).toBeVisible();
 await expect(page.getByRole('group',{name:'On-screen keyboard'})).toHaveCount(0);
 await page.reload();
 await expect(page.getByRole('region',{name:'Solution revealed'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Start puzzle',exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Copy result',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Statistics',exact:true}).click();
 await expect(page.locator('.stats-overview div').filter({hasText:'Solved'}).locator('dd')).toHaveText('0');
 await expect(page.locator('.stats-overview div').filter({hasText:'Started'}).locator('dd')).toHaveText('1');
});

test('solved result can be copied without spoilers and survives reload',async({page,context})=>{
 await context.grantPermissions(['clipboard-read','clipboard-write']);
 await page.goto('/cryptoquote/');
 const daily=createDailyPuzzle();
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
 await page.getByRole('button',{name:'Copy result',exact:true}).click();
 await expect(page.getByText('Result copied.',{exact:true})).toBeVisible();
 const copied=await page.evaluate(()=>navigator.clipboard.readText());
 expect(copied.replace(/\r\n/g,'\n')).toMatch(/^🧩 Cryptoquote · \d{4}-\d{2}-\d{2} \(UTC\)\n✓ Solved · Hard(?: · \d+:\d{2})?\nhttps:\/\/telaryn\.app\/cryptoquote\/$/);
 await page.reload();
 await expect(page.getByRole('button',{name:'Copy result',exact:true})).toBeVisible();
});

test('native share receives only the spoiler-free result and cancellation is harmless',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});
  Object.defineProperty(navigator,'share',{configurable:true,value:async(data:ShareData)=>{
   sessionStorage.setItem('test-share-payload',JSON.stringify(data));
   throw new DOMException('Cancelled','AbortError');
  }});
 });
 await page.goto('/cryptoquote/');
 const daily=createDailyPuzzle();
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
 await page.getByRole('button',{name:'Share result',exact:true}).click();
 const payload=JSON.parse((await page.evaluate(()=>sessionStorage.getItem('test-share-payload')))!);
 expect(Object.keys(payload)).toEqual(['text']);
 expect(payload.text).toMatch(/^🧩 Cryptoquote · \d{4}-\d{2}-\d{2} \(UTC\)\n✓ Solved · Hard(?: · \d+:\d{2})?\nhttps:\/\/telaryn\.app\/cryptoquote\/$/);
 await expect(page.getByRole('button',{name:'Share result',exact:true})).toBeEnabled();
 await expect(page.getByRole('button',{name:'Copy result',exact:true})).toBeVisible();
 await expect(page.getByText('Sharing unavailable.',{exact:false})).toHaveCount(0);
});

test('first visit help persists, can be reopened and about links home',async({page})=>{
  await page.goto('/cryptoquote/');
  await page.evaluate(()=>localStorage.removeItem('cryptoquote:help:v1'));
  // The init script above is used only for the existing gameplay tests.
  await page.getByRole('button',{name:'How to Play',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'How to Play'});
  await expect(dialog).toBeVisible();
  await page.getByRole('button',{name:"Let's Play",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  expect(await page.evaluate(()=>localStorage.getItem('cryptoquote:help:v1'))).toBe('seen');
  await page.getByRole('button',{name:'How to Play',exact:true}).click();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button',{name:'How to Play',exact:true})).toBeFocused();
  await page.getByRole('button',{name:'About',exact:true}).click();
  await expect(page.getByRole('dialog',{name:'About Cryptoquote'}).getByRole('link',{name:'Explore Telaryn'})).toHaveAttribute('href','/');
});
