import { expect, test } from '@playwright/test';
import { mockData } from './fixtures';

// Uydurma SIS metni; gerçek öğrenci bilgisi içermez.
const studentRecord = [
  '1. YIL / GÜZ',
  '',
  'DERS\tKR.\tSON KAYIT\tSEÇILEN\tDURUM',
  'AA 101\t6\t2025/Güz\tAA 101\tB',
  '1. YIL / BAHAR',
  '',
  'DERS\tKR.\tSON KAYIT\tSEÇILEN\tDURUM',
  'CMPE 351\t6\t\t\t',
  'CMPE 321\t6\t\t\t',
].join('\n');

test('öğrenci durumunu yükler, önerilenleri ekler ve kayıt ilerlemesini işaretler', async ({ page }) => {
  await mockData(page);
  await page.goto('/');

  await page.getByText('Ders durumumu ekle (isteğe bağlı)', { exact: true }).click();
  await page.getByLabel('SIS → Öğrenci Bilgileri → Mevcut Müfredat sayfasını yapıştır').fill(studentRecord);
  await page.getByRole('button', { name: 'Ders durumumu yükle' }).click();

  await expect(page.getByRole('region', { name: 'Ders durumum' })).toBeVisible();
  await page.getByRole('button', { name: 'Önerilenlerle program kur (2 ders)' }).click();
  await expect(page.locator('.cart')).toContainText('CMPE 351');
  await expect(page.locator('.cart')).toContainText('CMPE 321');
  // G-074: kurunca Program bölümüne gidilir
  await expect(page.locator('#program')).toBeInViewport();
  await expect(page.getByText(/program bulundu/)).toBeVisible();

  await page.getByRole('button', { name: 'Kayıt günü modu' }).click();
  const registration = page.getByRole('dialog', { name: 'Kayıt günü' });
  await expect(registration.getByText('Kayıt ilerlemesi: 0 / 2 ders')).toBeVisible();
  await registration.getByRole('checkbox', { name: "CMPE 351 SIS'te eklendi" }).check();
  await expect(registration.getByText('Kayıt ilerlemesi: 1 / 2 ders')).toBeVisible();
});
