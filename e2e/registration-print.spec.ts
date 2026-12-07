import { expect, test } from '@playwright/test';
import { mockData } from './fixtures';

test('kayıt listesi yazdırılırken yalnız liste ve QR görünür', async ({ page }) => {
  await mockData(page);
  await page.goto('/');
  await page.getByRole('searchbox').fill('cmpe351');
  await page.getByRole('button', { name: /CMPE 351 Veritabanı Sistemleri/ }).click();
  await expect(page.getByText(/program bulundu/)).toBeVisible();
  await page.getByRole('button', { name: 'Kayıt günü modu' }).click();
  const dialog = page.getByRole('dialog', { name: 'Kayıt günü' });
  await expect(dialog.getByRole('button', { name: 'Yazdır' })).toBeVisible();

  await page.emulateMedia({ media: 'print' });
  await expect(dialog.locator('.regmode-list').first()).toBeVisible();
  await expect(dialog.locator('.regmode-qr svg, .regmode-qr canvas, .regmode-qr img').first()).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Yazdır' })).toBeHidden();
  await expect(dialog.getByRole('button', { name: 'Kapat' })).toBeHidden();
  await expect(page.locator('header.top')).toBeHidden();
});
