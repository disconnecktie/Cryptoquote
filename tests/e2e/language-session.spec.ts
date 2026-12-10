import {test,expect} from '@playwright/test';

test.beforeEach(async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('cryptoquote:help:v1','seen'));
});
test('production build restores a saved Polish beta preference',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('cryptoquote:language:v1','pl'));
 await page.goto('/cryptoquote/');
 await expect(page.locator('html')).toHaveAttribute('lang','pl');
 await expect(page.getByRole('combobox')).toHaveValue('pl');
 await expect(page.getByRole('button',{name:'Rozpocznij zagadkę',exact:true})).toBeVisible();
 await page.getByRole('combobox').selectOption('en');
 await expect(page.locator('html')).toHaveAttribute('lang','en');
 await expect(page.getByRole('button',{name:'Start puzzle',exact:true})).toBeVisible();
});
test('development language switching preserves separate guesses and preference',async({page})=>{
 await page.goto('http://127.0.0.1:4174/cryptoquote/');
 await page.getByRole('button',{name:'Start puzzle',exact:true}).click();
 const enTile=page.getByRole('group',{name:'Encrypted quotation'}).getByRole('button').first();
 const encrypted=(await enTile.getAttribute('aria-label'))!.match(/^Encrypted ([A-Z])/)![1]!;
 const guess=encrypted==='A'?'B':'A';
 await enTile.click();await page.keyboard.press(guess);
 const enLabel='Encrypted '+encrypted+', guess '+guess;
 await expect(enTile).toHaveAttribute('aria-label',enLabel);
 await page.getByRole('combobox').selectOption('pl');
 await expect(page.locator('html')).toHaveAttribute('lang','pl');
 await page.getByRole('button',{name:'Rozpocznij zagadkę'}).click();
 const plTile=page.getByRole('group',{name:'Zaszyfrowany cytat'}).getByRole('button').first();
 const original=(await plTile.getAttribute('aria-label'))!;
 const letter=original.includes('litera Ł,')?'Ż':'Ł';
 await plTile.click();
 await page.getByRole('button',{name:'Wpisz '+letter,exact:true}).click();
 const plLabel=original.replace('pusta',letter);
 await expect(plTile).toHaveAttribute('aria-label',plLabel);
 await page.getByRole('combobox').selectOption('en');
 await expect(enTile).toHaveAttribute('aria-label',enLabel);
 await page.getByRole('combobox').selectOption('pl');
 await expect(plTile).toHaveAttribute('aria-label',plLabel);
 await page.reload();
 await expect(page.locator('html')).toHaveAttribute('lang','pl');
 await expect(plTile).toHaveAttribute('aria-label',plLabel);
 const records=await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('cryptoquote:daily:')));
 expect(records.some(k=>k.startsWith('cryptoquote:daily:v1:'))).toBe(true);
 expect(records.some(k=>k.startsWith('cryptoquote:daily:pl:v1:'))).toBe(true);
});
