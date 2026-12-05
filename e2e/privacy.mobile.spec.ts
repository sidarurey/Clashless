import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { mockData } from './fixtures';

test('gizlilik bilgisine ana sayfa footerından erişilir', async ({ page }) => {
  await mockData(page);
  await page.goto('/');

  const link = page.getByRole('link', { name: 'Gizlilik' });
  await expect(link).toHaveAttribute('href', '/gizlilik.html');
  if ((page.viewportSize()?.width ?? 1280) <= 600) {
    const box = await link.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
  await link.click();

  await expect(page).toHaveURL(/\/gizlilik\.html$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Gizlilik' })).toBeVisible();
  for (const heading of [
    'Ders durumu ve cihazda saklananlar',
    'Paylaşım bağlantıları',
    'Analitik ve hız ölçümü',
    'Verilerimi nasıl silebilirim?',
  ]) {
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  }

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const audit = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(audit.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
});
