// Telefonda rahat kullanım: yalnızca telefon projesinde çalışır.
import { expect, test } from '@playwright/test';
import { mockData } from './fixtures';

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile' && info.project.name !== 'small', 'yalnızca telefon');
  await mockData(page);
  await page.goto('/');
  await expect(page.getByText('Veri güncellemesi: 4 Aralık 2026')).toBeVisible();
  const search = page.getByRole('searchbox');
  await search.fill('cmpe351');
  await search.press('Enter');
  await search.fill('cmpe 321');
  await search.press('Enter');
  await expect(page.getByText(/program bulundu/)).toBeAttached();
});

test('alt çubuk: program sayısı görünür, dokununca sonuca gider', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: 'Bölümler' });
  await expect(nav).toBeVisible();
  const program = nav.getByRole('button', { name: /Program/ });
  await expect(program).toContainText(/\d/);
  await program.click();
  await expect(page.getByText(/program bulundu/)).toBeInViewport();
});

test('alt çubuk görünen bölümü vurgular (aria-current)', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: 'Bölümler' });
  await nav.getByRole('button', { name: /Program/ }).click();
  await expect(nav.getByRole('button', { name: /Program/ })).toHaveAttribute('aria-current', 'true');
  await nav.getByRole('button', { name: /Dersler/ }).click();
  await expect(nav.getByRole('button', { name: /Dersler/ })).toHaveAttribute('aria-current', 'true');
  await expect(nav.getByRole('button', { name: /Program/ })).not.toHaveAttribute('aria-current');
});

test('telefonda gün gün liste açılır; tabloda bloğa dokununca ayrıntı', async ({ page }) => {
  await expect(page.getByTestId('day-list')).toBeVisible();
  await expect(page.getByTestId('day-list')).toContainText('CMPE 351');
  await page.getByRole('button', { name: 'Tablo' }).click();
  await page
    .getByRole('button', { name: /^CMPE 351\.\S+.*ayrıntı$/ })
    .first()
    .click();
  await expect(page.getByRole('region', { name: 'Section ayrıntısı' })).toContainText(
    'Veritabanı Sistemleri',
  );
});

test('kaydırarak sonraki programa geçilir', async ({ page }) => {
  // Test verisinde CMPE 321 ile tek program çıkar; yalnız CMPE 351 kalınca 2 program olur.
  await page.getByRole('button', { name: 'CMPE 321 dersini çıkar' }).click();
  const pos = page.locator('.pager-pos');
  await expect(pos).toContainText('1 / 2');
  // Gerçek dokunma olayları (Touch nesneleriyle): sola 220 px kaydır.
  await page.getByTestId('swipe-area').evaluate((el) => {
    const r = el.getBoundingClientRect();
    const t = (x: number, y: number) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
    const y = r.top + 40;
    el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(r.left + 290, y)] }));
    el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [t(r.left + 70, y + 5)] }));
  });
  await expect(pos).toContainText('2 /');
});

test('tercihler kapalı başlar, özet görünür; alt çubuktan açılır', async ({ page }) => {
  const box = page.locator('details.prefs-box');
  await expect(box).not.toHaveAttribute('open', '');
  await expect(box.locator('summary')).toContainText('boşlukları azalt');
  await page.getByRole('navigation', { name: 'Bölümler' }).getByRole('button', { name: 'Tercihler' }).click();
  await expect(box).toHaveAttribute('open', '');
});

test('dokunma alanları en az 44 px ve yatay taşma yok', async ({ page }) => {
  const small = await page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        '.side button, .side select, .side label.link, .results-panel button, .foot a, .foot summary, .mobile-nav button',
      ),
    ]
      .filter((el) => el.offsetParent !== null)
      .map((el) => ({ t: el.textContent?.trim().slice(0, 20), h: el.getBoundingClientRect().height }))
      .filter((x) => x.h < 43.5),
  );
  expect(small).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('uygulama simgeleri: manifest PNG içerir', async ({ page }) => {
  const manifest = await (await page.request.get('/manifest.webmanifest')).json();
  const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes);
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
  expect(manifest.icons.some((i: { purpose: string }) => i.purpose === 'maskable')).toBe(true);
  expect((await page.request.get('/icons/apple-touch-icon.png')).status()).toBe(200);
});

test('uzun plan adı taşmaz: kısaltılır, tamamı title ile görülür (G-100)', async ({ page }) => {
  const long = 'Çok uzun bir plan adı ki telefonda sığmazW';
  const input = page.getByLabel('Plan adı');
  await input.scrollIntoViewIfNeeded();
  await input.fill(long);
  await page.getByRole('button', { name: 'Planı kaydet' }).click();
  const chip = page.locator('.plan-name').first();
  await expect(chip).toHaveAttribute('title', long.slice(0, 40));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const box = await chip.boundingBox();
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test('arama kutusu sonuçlar kayarken üstte kalır (G-092)', async ({ page }) => {
  const search = page.getByRole('searchbox');
  await search.fill('c');
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(300);
  const pos = await search.evaluate((el) => getComputedStyle(el).position);
  expect(pos).toBe('sticky');
});

test('%200 yazı boyutunda yatay taşma yok (G-120)', async ({ page }) => {
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.waitForTimeout(200);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
