import {test,expect} from '@playwright/test';
test('first visit opens help, dismissing persists across reload',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.goto('/cryptoquote/');
  const dialog=page.getByRole('dialog',{name:'How to Play'});
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button',{name:"Let's Play",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Start puzzle',exact:true})).toBeVisible();
});
