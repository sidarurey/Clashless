// Paylaşım linki (QR'ın taşıdığı kilitli link gibi): kilitlenen program temiz bir tarayıcıda aynı section'larla açılır.
import { expect, test, type Page } from '@playwright/test';
import { mockData } from './fixtures';

const sections = async (page: Page) => {
  await page.getByRole('button', { name: 'Kayıt günü modu' }).click();
  const dialog = page.getByRole('dialog', { name: 'Kayıt günü' });
  const text = await dialog.locator('li[aria-label="CMPE 351"] .regmode-sections').innerText();
  await dialog.getByRole('button', { name: 'Kapat' }).click();
  return text;
};

test("kilitlenen ikinci program paylaşım linkiyle aynı section'larla açılır", async ({
  page,
  context,
  browser,
}) => {
  await mockData(page);
  await page.goto('/');
  const search = page.getByRole('searchbox');
  await search.fill('cmpe351');
  await page.getByRole('button', { name: /CMPE 351 Veritabanı Sistemleri/ }).click();
  // Tek ders, iki section takımı: iki program çıkar.
  await expect(page.getByText(/^2 program bulundu/)).toBeVisible();
  const first = await sections(page);

  // Varsayılan değil, ikinci programı seç ve kilitle.
  await page.getByRole('button', { name: 'Sonraki program' }).click();
  await page.getByRole('button', { name: 'Bu programı kilitle' }).click();
  await expect(page.getByText(/^1 program bulundu/)).toBeVisible();
  const locked = await sections(page);
  expect(locked).not.toBe(first);

  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  await page.getByRole('button', { name: /Paylaşım linkini kopyala|Programı paylaş/ }).click();
  const url = await page.evaluate(() => navigator.clipboard.readText());

  // Temiz profil: yalnız linkten.
  const freshContext = await browser.newContext({ ...test.info().project.use });
  const fresh = await freshContext.newPage();
  await mockData(fresh);
  await fresh.goto(url);
  await expect(fresh.getByText(/^1 program bulundu/)).toBeVisible();
  expect(await sections(fresh)).toEqual(locked);
  await freshContext.close();
});
