import { expect, test } from '@playwright/test';
import { TERM } from './fixtures';

test.use({ serviceWorkers: 'allow' });

test('kayıt günü internet kesilse de site ve ders verisi açılır', async ({ page, context }) => {
  // Service worker'ın isteklerini de yakalamak için bağlam düzeyinde yönlendirme.
  await context.route('**/data/terms.json', (r) =>
    r.fulfill({ json: [{ id: TERM.id, label: TERM.label, updatedAt: TERM.updatedAt }] }),
  );
  await context.route('**/data/2026-1.json', (r) => r.fulfill({ json: TERM }));

  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload(); // artık service worker kontrolünde: veri önbelleğe alınır
  await expect(page.getByText('Veri güncellemesi: 4 Aralık 2026')).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Clashless' })).toBeVisible();
  await expect(page.getByText('Veri güncellemesi: 4 Aralık 2026')).toBeVisible();
  await page.getByRole('searchbox').fill('cmpe351');
  await expect(page.getByRole('button', { name: /CMPE 351/ })).toBeVisible();
  await context.setOffline(false);
});
