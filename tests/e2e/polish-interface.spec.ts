import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem('cryptoquote:help:v1','seen');
  localStorage.setItem('cryptoquote:language:v1','pl');
 });
 await page.goto('http://127.0.0.1:4174/cryptoquote/');
});
test('Polish difficulty and reveal confirmations use localized text',async({page})=>{
 await page.getByRole('button',{name:'Rozpocznij zagadkę',exact:true}).click();
 await page.getByRole('button',{name:'łatwy',exact:true}).click();
 const confirm=page.getByRole('region',{name:'Potwierdź obniżenie poziomu trudności'});
 await expect(confirm.getByRole('heading')).toHaveText('Zmienić poziom trudności na łatwy?');
 await confirm.getByRole('button',{name:'Anuluj',exact:true}).click();
 await page.getByRole('button',{name:'łatwy',exact:true}).click();
 await confirm.getByRole('button',{name:'Zmień na łatwy',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Analiza liter'})).toBeVisible();
 await page.getByRole('button',{name:'Pokaż rozwiązanie',exact:true}).click();
 const reveal=page.getByRole('region',{name:'Potwierdź ujawnienie rozwiązania'});
 await reveal.getByRole('button',{name:'Pokaż odpowiedź',exact:true}).click();
 await expect(page.getByRole('region',{name:'Rozwiązanie ujawnione'})).toBeVisible();
 await expect(page.getByRole('region',{name:'Następna zagadka dnia'})).toBeVisible();
});
test('Polish help, statistics, theme, and keyboard layout',async({page})=>{
 await page.getByRole('button',{name:'Jak grać',exact:true}).click();
 const help=page.getByRole('dialog',{name:'Jak grać'});
 await expect(help.getByText('Powtarzająca się litera B oznacza M w obu miejscach.')).toBeVisible();
 await help.getByRole('button',{name:'Zagrajmy',exact:true}).click();
 await page.getByRole('button',{name:'Rozpocznij zagadkę',exact:true}).click();
 await page.getByRole('button',{name:'Statystyki',exact:true}).click();
 const stats=page.getByRole('region',{name:'Twoje statystyki'});
 await expect(stats.locator('.stats-overview div').filter({hasText:'Rozpoczęte'}).locator('dd')).toHaveText('1');
 await expect(stats.getByText('Najlepszy czas').first()).toBeVisible();
 await page.getByRole('button',{name:'Motyw: Jasny',exact:true}).click();
 await expect(page.locator('html')).toHaveAttribute('data-cryptoquote-theme','light');
 await page.setViewportSize({width:1280,height:900});
 const tracker=page.getByRole('group',{name:'Tabela podstawień'});
 await expect(tracker.getByRole('button')).toHaveCount(32);
 expect(await tracker.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(8);
 for(const width of [320,393,768,1280]){
  await page.setViewportSize({width,height:850});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await expect(page.getByRole('button',{name:'Wpisz Ż',exact:true})).toBeVisible();
 }
});
test('Polish self-substitution feedback is localized',async({page})=>{
 await page.getByRole('button',{name:'Rozpocznij zagadkę',exact:true}).click();
 const tile=page.getByRole('group',{name:'Zaszyfrowany cytat'}).getByRole('button').first();
 const encrypted=(await tile.getAttribute('aria-label'))!.match(/^Zaszyfrowana litera (.),/)![1]!;
 await tile.click();
 await page.getByRole('button',{name:'Wpisz '+encrypted,exact:true}).click();
 await expect(page.locator('.feedback')).toHaveText('Litera nie może zastępować samej siebie.');
});
