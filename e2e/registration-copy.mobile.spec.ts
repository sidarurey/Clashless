import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { mockData } from './fixtures';

test('kopyalama onayı düğme genişliğini ve dar ekranı korur', async ({ page, context }) => {
  await mockData(page);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');

  const search = page.getByRole('searchbox');
  await search.fill('cmpe351');
  await page.getByRole('button', { name: /CMPE 351 Veritabanı Sistemleri/ }).click();
  await expect(page.getByText(/program bulundu/)).toBeVisible();
  await page.getByRole('button', { name: 'Kayıt günü modu' }).click();

  await expect(page.getByRole('button', { name: 'CMPE 351 kodunu kopyala' })).toBeVisible();
  const button = page.locator('.regmode-code').first();
  const widthBefore = (await button.boundingBox())?.width;

  await button.click();

  const label = button.locator('.regmode-code-label');
  await expect(label).toHaveText('✓ Kopyalandı');
  await expect(button).toHaveAccessibleName('CMPE 351, ✓ Kopyalandı');
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    report.violations.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical',
    ),
  ).toEqual([]);
  const projectName = test.info().project.name;
  if (projectName === 'desktop' || projectName === 'small') {
    await test.info().attach(`kopyalama-onayi-${projectName}`, {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
  }
  const widthAfter = (await button.boundingBox())?.width;
  expect(widthAfter).toBe(widthBefore);
  const horizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(horizontalOverflow).toBeLessThanOrEqual(0);
});
