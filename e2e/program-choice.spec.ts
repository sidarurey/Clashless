// "Bölümünü seç": ders durumu yapıştırmadan bölüm ve dönem seçilir, o dönemin dersleri önerilir; seçim kalıcıdır.
import { expect, test } from '@playwright/test';
import { TERM } from './fixtures';

// Yenilemeden sonra service worker veri isteğini sahte veriden önce karşılamasın.
test.use({ serviceWorkers: 'block' });

const term = {
  ...TERM,
  programs: [
    {
      id: 'dm',
      name: 'Deneme Mühendisliği',
      semesters: [
        { year: 1, semester: 'GÜZ', items: [{ item: 'CMPE 351', credits: 6 }] },
        { year: 2, semester: 'BAHAR', items: [{ item: 'CMPE 321', credits: 6 }] },
      ],
    },
  ],
};

test('bölüm ve dönem seçilince o dönemin dersleri önerilir, eklenir ve seçim yenilemede kalır', async ({
  page,
}) => {
  await page.route('**/data/terms.json', (r) =>
    r.fulfill({ json: [{ id: term.id, label: term.label, updatedAt: term.updatedAt }] }),
  );
  await page.route('**/data/2026-1.json', (r) => r.fulfill({ json: term }));
  await page.goto('/');

  await page.getByText('Ders durumumu ekle (isteğe bağlı)', { exact: true }).click();
  const semester = page.getByLabel('Kaydolacağın dönem');
  await expect(semester).toBeDisabled();
  await page.getByLabel('Bölümün').selectOption({ label: 'Deneme Mühendisliği' });
  await semester.selectOption({ label: '1. yıl Güz' });
  await page.getByRole('button', { name: 'Önerileri göster' }).click();

  const status = page.getByRole('region', { name: 'Ders durumum' });
  await expect(status.getByRole('heading', { name: 'Deneme Mühendisliği · 1. yıl Güz' })).toBeVisible();
  await status
    .getByRole('button', { name: /CMPE 351/ })
    .first()
    .click();
  await expect(page.locator('.cart')).toContainText('CMPE 351');
  await expect(page.getByText(/program bulundu/)).toBeVisible();

  await page.reload();
  await expect(
    page
      .getByRole('region', { name: 'Ders durumum' })
      .getByRole('heading', { name: 'Deneme Mühendisliği · 1. yıl Güz' }),
  ).toBeVisible();
  await expect(page.locator('.cart')).toContainText('CMPE 351');
});
