import { expect, test } from '@playwright/test';
import { TERM } from './fixtures';

// Not: Playwright'ın çevrim dışı modu service worker'ın kendi isteklerini etkilemez. Bu test uygulama kabuğunun
// (önbellekten) çevrim dışı açıldığını sınar; önbellek işaretleme mantığı src/pwa/markCached.test.ts'te,
// kullanıcıya uyarı gösterimi aşağıdaki ikinci testte sınanır.

test.use({ serviceWorkers: 'allow' });

test('kayıt günü internet kesilse de site ve ders verisi açılır', async ({ page, context }) => {
  // Veri, derlenmiş sitede gerçek dosya (e2e/prepare-data.ts): service worker gerçek ağ/önbellekle sınanır.

  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload(); // artık service worker kontrolünde: veri önbelleğe alınır
  await expect(page.getByText('Veri güncellemesi: 4 Aralık 2026')).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Clashless' })).toBeVisible();
  // Ağ zaman aşımı (4 sn) sonrası önbelleğe düşülür.
  await expect(page.getByText('Veri güncellemesi: 4 Aralık 2026')).toBeVisible({ timeout: 15_000 });
  await page.getByRole('searchbox').fill('cmpe351');
  await expect(page.getByRole('button', { name: /CMPE 351/ })).toBeVisible();
  await context.setOffline(false);
});

test.describe('önbellek uyarısı', () => {
  test.use({ serviceWorkers: 'block' });
  test('veri cihazdaki önbellekten geldiyse öğrenciye açıkça söylenir', async ({ page }) => {
    const headers = { 'x-clashless-cache': '1' };
    await page.route('**/data/terms.json', (r) =>
      r.fulfill({ json: [{ id: TERM.id, label: TERM.label, updatedAt: TERM.updatedAt }], headers }),
    );
    await page.route('**/data/2026-1.json', (r) => r.fulfill({ json: TERM, headers }));
    await page.goto('/');
    await expect(page.getByText(/bu cihazda kaydedilen ders verisi gösteriliyor/)).toBeVisible();
  });
});
