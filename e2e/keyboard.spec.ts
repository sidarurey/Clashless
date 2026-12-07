import { expect, test, type Page } from '@playwright/test';
import { mockData } from './fixtures';

// G-113: fare olmadan baştan sona akış; odak hiç görünmez bir öğeye düşmez.
async function tabTo(page: Page, match: (el: { role: string; name: string }) => boolean, max = 80) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const r = el.getBoundingClientRect();
      return {
        role: el.getAttribute('role') ?? el.tagName.toLowerCase(),
        type: el.getAttribute('type') ?? '',
        name: (el.getAttribute('aria-label') ?? el.textContent ?? '').trim(),
        visible: r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden',
        skip: el.classList.contains('skip-link') || el.closest('.sr-only') !== null,
      };
    });
    if (!info) continue;
    if (!info.skip) expect(info.visible, `görünmez odak: ${info.role} ${info.name}`).toBe(true);
    const role = info.role === 'input' ? info.type : info.role;
    if (match({ role, name: info.name })) return;
  }
  throw new Error('Tab ile hedefe ulaşılamadı');
}

test('klavyeyle ders ekle, kayıt modunu aç ve kapat', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Klavye akışı masaüstünde');
  await mockData(page);
  await page.goto('/');
  await expect(page.getByText('Veri güncellemesi: 4 Aralık 2026')).toBeVisible();

  await tabTo(page, (e) => e.role === 'search');
  await page.keyboard.type('cmpe351');
  await page.keyboard.press('Enter');
  await expect(page.locator('.cart')).toContainText('CMPE 351');
  await expect(page.getByText(/program bulundu/)).toBeVisible();

  await tabTo(page, (e) => e.name === 'Kayıt günü modu', 150);
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Kayıt günü' });
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Kayıt günü modu' })).toBeFocused();
});
