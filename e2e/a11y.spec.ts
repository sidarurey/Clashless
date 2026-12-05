// Otomatik erişilebilirlik denetimi (axe): ciddi ve kritik ihlal olmamalı.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { mockData } from './fixtures';

const scan = async (page: import('@playwright/test').Page) => {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  return r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map(
      (v) =>
        `${v.id}: ${v.nodes
          .map((n) => n.target.join(' '))
          .slice(0, 3)
          .join(' | ')}`,
    );
};

test('ana akış ve açılan paneller erişilebilir', async ({ page }) => {
  await mockData(page);
  await page.goto('/');
  await expect(page.getByText('Veri güncellemesi: 4 Aralık 2026')).toBeVisible();
  expect(await scan(page)).toEqual([]);
  const search = page.getByRole('searchbox');
  await search.fill('cmpe351');
  await search.press('Enter');
  await expect(page.getByText(/program bulundu/)).toBeAttached();
  expect(await scan(page)).toEqual([]);

  // Ders ayrıntısı açıkken.
  await page.locator('details.cart-more').first().locator('summary').click();
  expect(await scan(page)).toEqual([]);

  // İki favori program yan yana karşılaştırılırken.
  await page.getByRole('button', { name: '☆ Favori' }).click();
  await page.getByRole('button', { name: 'Sonraki program' }).click();
  await page.getByRole('button', { name: '☆ Favori' }).click();
  await page.getByRole('button', { name: 'Karşılaştır' }).click();
  await expect(page.getByRole('heading', { name: 'Favorileri karşılaştır' })).toBeVisible();
  expect(await scan(page)).toEqual([]);
  await page.getByRole('button', { name: 'Karşılaştırmayı kapat' }).click();

  // Ders durumu yüklüyken (öneri düğmeleri) ve gün gün listede de
  await page.getByText('Ders durumumu ekle (isteğe bağlı)').click();
  await page
    .getByRole('textbox', { name: /Mevcut Müfredat/ })
    .fill('1. YIL / GÜZ\nCMPE 321\t6\t\t\t\t\t\nCMPE 351\t6\t\t\t\t\t\n');
  await page.getByRole('button', { name: 'Ders durumumu yükle' }).click();
  await expect(page.getByRole('region', { name: 'Ders durumum' })).toBeVisible();
  await page.getByRole('button', { name: 'Gün gün' }).click();
  expect(await scan(page)).toEqual([]);

  // Ders durumu tablosu açıkken; dar ekranda sayfa yatay taşmaz (kaydırma tablonun içinde).
  await page.getByText(/^Ders durumu tablosu \(/).click();
  await expect(page.getByRole('table', { name: 'Ders durumu tablosu' })).toBeVisible();
  expect(await scan(page)).toEqual([]);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);

  // Tercihler açıkken.
  const preferences = page.locator('details.prefs-box');
  if (!(await preferences.evaluate((el) => (el as HTMLDetailsElement).open))) {
    await preferences.locator('summary').click();
  }
  expect(await scan(page)).toEqual([]);

  // Kayıt günü penceresi açıkken.
  await page.getByRole('button', { name: 'Kayıt günü modu' }).click();
  await expect(page.getByRole('dialog', { name: 'Kayıt günü' })).toBeVisible();
  expect(await scan(page)).toEqual([]);
});

test('koyu temada da kontrast ve etiketler erişilebilir', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await mockData(page);
  await page.goto('/');
  await expect(page.getByText('Veri güncellemesi: 4 Aralık 2026')).toBeVisible();
  expect(await scan(page)).toEqual([]);
  const search = page.getByRole('searchbox');
  await search.fill('cmpe351');
  await search.press('Enter');
  await expect(page.getByText(/program bulundu/)).toBeAttached();
  expect(await scan(page)).toEqual([]);
  // Ders durumu yüklüyken ve kayıt günü penceresi açıkken.
  await page.getByText('Ders durumumu ekle (isteğe bağlı)').click();
  await page
    .getByLabel('SIS → Öğrenci Bilgileri → Mevcut Müfredat sayfasını yapıştır')
    .fill(
      ['1. YIL / GÜZ', '', 'DERS\tKR.\tSON KAYIT\tSEÇILEN\tDURUM', 'MATH 101\t6\t2025/Güz\tMATH 101\tF'].join(
        '\n',
      ),
    );
  await page.getByRole('button', { name: 'Ders durumumu yükle' }).click();
  await expect(page.getByRole('region', { name: 'Ders durumum' })).toBeVisible();
  expect(await scan(page)).toEqual([]);
  await page.getByRole('button', { name: 'Kayıt günü modu' }).click();
  await expect(page.getByRole('dialog', { name: 'Kayıt günü' })).toBeVisible();
  expect(await scan(page)).toEqual([]);
});

test('açık temada da kontrast ve etiketler erişilebilir; seçim yenilemede kalır', async ({ page }) => {
  await mockData(page);
  await page.goto('/');
  await expect(page.getByText('Veri güncellemesi: 4 Aralık 2026')).toBeVisible();
  await page.getByRole('button', { name: 'Açık tema' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await scan(page)).toEqual([]);
  const search = page.getByRole('searchbox');
  await search.fill('cmpe351');
  await search.press('Enter');
  await expect(page.getByText(/program bulundu/)).toBeAttached();
  expect(await scan(page)).toEqual([]);
  await page.getByRole('button', { name: 'Kayıt günü modu' }).click();
  await expect(page.getByRole('dialog', { name: 'Kayıt günü' })).toBeVisible();
  expect(await scan(page)).toEqual([]);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('button', { name: 'Koyu tema' })).toBeVisible();
});
