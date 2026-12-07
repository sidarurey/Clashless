import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { TERM } from './fixtures';

const sec = (courseCode: string, code: string, day: number, hour: number) => ({
  id: `${courseCode}.${code}`,
  code,
  parent: null,
  online: false,
  sessions: [{ day, hours: [hour], room: 'Deneme', instructors: [] }],
});

test('section dolunca işaretli ders sabit kalır, program değişir ve geri alınır', async ({ page }) => {
  const term = {
    ...TERM,
    courses: [
      {
        code: 'CMPE 351',
        name: 'Veritabanı Sistemleri',
        sourceUrl: '',
        sections: [sec('CMPE 351', '01', 0, 9), sec('CMPE 351', '02', 1, 9)],
      },
      {
        code: 'CMPE 321',
        name: 'Computer Architecture',
        sourceUrl: '',
        sections: [sec('CMPE 321', '01', 3, 9)],
      },
    ],
  };
  await page.route('**/data/terms.json', (route) =>
    route.fulfill({ json: [{ id: term.id, label: term.label, updatedAt: term.updatedAt }] }),
  );
  await page.route('**/data/2026-1.json', (route) => route.fulfill({ json: term }));
  await page.goto('/');
  const search = page.getByRole('searchbox');
  await search.fill('cmpe351');
  await page.getByRole('button', { name: /CMPE 351 Veritabanı Sistemleri/ }).click();
  await search.fill('cmpe321');
  await page.getByRole('button', { name: /CMPE 321/ }).click();
  await expect(page.getByText(/program bulundu/)).toBeVisible();
  await page.getByRole('button', { name: 'Kayıt günü modu' }).click();

  const dialog = page.getByRole('dialog', { name: 'Kayıt günü' });
  const cmpe351 = dialog.locator('li[aria-label="CMPE 351"] .regmode-sections');
  const cmpe321 = dialog.locator('li[aria-label="CMPE 321"] .regmode-sections');
  const cmpe321Added = dialog.getByRole('checkbox', { name: "CMPE 321 SIS'te eklendi" });
  await cmpe321Added.check();
  const original351 = await cmpe351.innerText();
  const original321 = await cmpe321.innerText();

  await dialog.getByRole('button', { name: 'CMPE 351 Section doldu' }).click();

  await expect(cmpe351).not.toHaveText(original351);
  await expect(cmpe321).toHaveText(original321);
  await expect(cmpe321Added).toBeChecked();
  await expect(dialog).toBeVisible();
  if (test.info().project.name === 'desktop' || test.info().project.name === 'small') {
    await test.info().attach(test.info().project.name === 'small' ? 'G-005 320 px' : 'G-005 masaüstü', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
  }
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    report.violations.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical',
    ),
  ).toEqual([]);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);

  await dialog.getByRole('button', { name: 'Geri al' }).click();

  await expect(cmpe351).toHaveText(original351);
  await expect(cmpe321).toHaveText(original321);
  await expect(cmpe321Added).toBeChecked();

  // G-020: kapat-aç, işaret kalır
  await dialog.getByRole('button', { name: 'Kapat' }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole('button', { name: 'Kayıt günü modu' }).click();
  await expect(dialog).toBeVisible();
  await expect(cmpe321Added).toBeChecked();
  await expect(dialog.getByText('Kayıt ilerlemesi: 1 / 2 ders')).toBeVisible();
});
