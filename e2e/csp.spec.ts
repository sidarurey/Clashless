import { expect, test } from '@playwright/test';
import { mockData } from './fixtures';

// G-159: canlıdaki CSP önizlemede de var; ana akışta konsolda CSP ihlali çıkmaz.
test('CSP başlığı var ve ana akışta ihlal yok', async ({ page }) => {
  const violations: string[] = [];
  page.on('console', (m) => {
    if (/Content Security Policy|Content-Security-Policy/i.test(m.text())) violations.push(m.text());
  });
  await mockData(page);
  const res = await page.goto('/');
  expect(res?.headers()['content-security-policy']).toContain("default-src 'self'");
  await expect(page.getByText('Veri güncellemesi: 4 Aralık 2026')).toBeVisible();

  const search = page.getByRole('searchbox');
  await search.fill('cmpe351');
  await page.getByRole('button', { name: /CMPE 351 Veritabanı Sistemleri/ }).click();
  await expect(page.getByText(/program bulundu/)).toBeVisible();
  await page.getByRole('button', { name: 'Kayıt günü modu' }).click();
  await expect(page.getByRole('dialog', { name: 'Kayıt günü' })).toBeVisible();
  await page.keyboard.press('Escape');

  expect(violations).toEqual([]);
});
