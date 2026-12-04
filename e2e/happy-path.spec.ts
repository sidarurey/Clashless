import { expect, test } from '@playwright/test';
import { mockData } from './fixtures';

test('ders ekle, program gör, linki paylaş ve aynı sepeti geri yükle', async ({ page, context, browser }) => {
  await mockData(page);
  await page.goto('/');
  await expect(page.getByText('Veri güncellemesi: 4 Aralık 2026')).toBeVisible();

  const search = page.getByRole('searchbox');
  await search.fill('cmpe351');
  await page.getByRole('button', { name: /CMPE 351 Veritabanı Sistemleri/ }).click();
  await search.fill('cmpe 321');
  await page.getByRole('button', { name: /CMPE 321/ }).click();

  await expect(page.getByText(/program bulundu/)).toBeVisible();
  await expect(page.getByRole('table')).toContainText('CMPE 351');

  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Paylaşım linkini kopyala' }).click();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toContain('#p=');

  // Temiz profil: sepet yerel kayıttan değil, yalnızca linkten gelmeli.
  const freshContext = await browser.newContext();
  const fresh = await freshContext.newPage();
  await mockData(fresh);
  await fresh.goto(url);
  await expect(fresh.getByText(/program bulundu/)).toBeVisible();
  await expect(fresh.locator('.cart')).toContainText('CMPE 351');
  await expect(fresh.locator('.cart')).toContainText('CMPE 321');
  await freshContext.close();
});

test('yatay sayfa kaydırması yok', async ({ page }) => {
  await mockData(page);
  await page.goto('/');
  await expect(page.getByText('Veri güncellemesi: 4 Aralık 2026')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
