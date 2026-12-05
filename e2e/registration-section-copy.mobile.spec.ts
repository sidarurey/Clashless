import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { mockData } from './fixtures';

test('section kodları ayrı düğmeyle kopyalanır ve dar ekranda taşmaz', async ({ page, context }) => {
  await mockData(page);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');

  const search = page.getByRole('searchbox');
  await search.fill('cmpe351');
  await page.getByRole('button', { name: /CMPE 351 Veritabanı Sistemleri/ }).click();
  await expect(page.getByText(/program bulundu/)).toBeVisible();
  await page.getByRole('button', { name: 'Kayıt günü modu' }).click();

  const sectionCopy = page.getByRole('button', { name: "CMPE 351 section'larını kopyala" });
  await expect(sectionCopy).toBeVisible();
  await expect(sectionCopy).toHaveText('Kopyala');
  const sectionButtonHeight = (await sectionCopy.boundingBox())?.height;
  expect(sectionButtonHeight).toBeGreaterThanOrEqual(44);
  const displayedSections = (await page.locator('.regmode-sections').first().innerText())
    .split(' + ')
    .join(', ');

  await sectionCopy.click();

  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(displayedSections);
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    report.violations.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical',
    ),
  ).toEqual([]);
  const horizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(horizontalOverflow).toBeLessThanOrEqual(0);

  // En büyük yazı boyutunda da dar ekranda yatay taşma yok.
  await page.getByRole('button', { name: 'A+ yazıyı büyüt' }).click();
  await page.getByRole('button', { name: 'A+ yazıyı büyüt' }).click();
  await expect(page.getByRole('dialog', { name: 'Kayıt günü' })).toHaveClass(/regmode-text-2/);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);

  const projectName = test.info().project.name;
  if (projectName === 'desktop' || projectName === 'small') {
    await test.info().attach(`section-kopyalama-${projectName}`, {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
  }
});
