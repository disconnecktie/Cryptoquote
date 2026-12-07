import { test, expect } from '@playwright/test';
test('built application loads at the public subpath', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/cryptoquote/');
  await expect(page.getByRole('heading', { name: 'Cryptoquote', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Coming soon' })).toBeVisible();
  expect(errors).toEqual([]);
});
test('mobile preview has no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/cryptoquote/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
