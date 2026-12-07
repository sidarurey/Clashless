import { expect, test } from '@playwright/test';
import { mockData } from './fixtures';

// G-124: kayıt modunda Tab sonda başa, Shift+Tab başta sona döner.
test('kayıt modunda odak döngüsü', async ({ page }) => {
  await mockData(page);
  await page.goto('/');
  await page.getByRole('searchbox').fill('cmpe351');
  await page.getByRole('button', { name: /CMPE 351 Veritabanı Sistemleri/ }).click();
  await expect(page.getByText(/program bulundu/)).toBeVisible();
  await page.getByRole('button', { name: 'Kayıt günü modu' }).click();
  const dialog = page.getByRole('dialog', { name: 'Kayıt günü' });
  await expect(dialog).toBeVisible();
  const inDialog = () => page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'));
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    expect(await inDialog()).toBe(true);
  }
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Shift+Tab');
    expect(await inDialog()).toBe(true);
  }
});
