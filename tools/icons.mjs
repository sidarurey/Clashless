// public/icon.svg'den uygulama simgeleri (PNG) üretir: Android/iPhone ana ekrana ekleme PNG ister.
// Çalıştır: node tools/icons.mjs  (Playwright Chromium ile çizer)
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const svg = readFileSync('public/icon.svg', 'utf8');
// Tam dolu kare (köşe yuvarlaması sistemden): maskable ve Apple simgesi için; içerik %80 güvenli alanda.
const inner = svg
  .replace(/<svg[^>]*>/, '')
  .replace('</svg>', '')
  .replace(/<rect width="512" height="512"[^>]*\/>/, '');
const fullBleed = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#1b2430"/><g transform="translate(51.2 51.2) scale(0.8)">${inner}</g></svg>`;

const targets = [
  { file: 'public/icons/icon-192.png', size: 192, src: svg },
  { file: 'public/icons/icon-512.png', size: 512, src: svg },
  { file: 'public/icons/maskable-512.png', size: 512, src: fullBleed },
  { file: 'public/icons/apple-touch-icon.png', size: 180, src: fullBleed },
];
const browser = await chromium.launch();
for (const t of targets) {
  const page = await browser.newPage({ viewport: { width: t.size, height: t.size } });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${t.src.replace('<svg ', `<svg width="${t.size}" height="${t.size}" `)}</body></html>`,
  );
  await page.locator('svg').screenshot({ path: t.file, omitBackground: true });
  await page.close();
}
await browser.close();
console.log('✓ simgeler: public/icons');
