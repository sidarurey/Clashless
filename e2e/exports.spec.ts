import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { mockData } from './fixtures';

test('program PNG ve takvim dosyası olarak iner, danışman metni kopyalanır', async ({ page, context }) => {
  await mockData(page);
  await page.goto('/');
  await page.getByRole('searchbox').fill('cmpe351');
  await page.getByRole('button', { name: /CMPE 351/ }).click();
  await expect(page.getByText(/program bulundu/)).toBeVisible();

  const [png] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Resim olarak indir (PNG)' }).click(),
  ]);
  expect(png.suggestedFilename()).toBe('clashless-program.png');
  const pngBytes = readFileSync((await png.path())!);
  expect(pngBytes.subarray(1, 4).toString()).toBe('PNG');
  expect(pngBytes.length).toBeGreaterThan(5000);

  const [ics] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Takvime aktar (.ics)' }).click(),
  ]);
  const icsText = readFileSync((await ics.path())!, 'utf8');
  expect(icsText).toContain('BEGIN:VCALENDAR');
  expect(icsText).toContain('RRULE:FREQ=WEEKLY;UNTIL=20270422T205959Z');
  // G-183: tatil günü tekrarı atlanır
  expect(icsText).toMatch(/EXDATE:20270305T\d{6}Z/);

  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Danışman için metni kopyala' }).click();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('Ders programı planım (2026-2027 Güz)');
});
