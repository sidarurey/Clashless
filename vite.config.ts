import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';
import { markCachedResponse } from './src/pwa/markCached.ts';

// G-159: yerel önizleme (e2e) canlıdaki güvenlik başlıklarıyla çalışsın; kaynak tek: vercel.json.
const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
  headers: { source: string; headers: { key: string; value: string }[] }[];
};
const securityHeaders = Object.fromEntries(
  (vercel.headers.find((h) => h.source === '/(.*)')?.headers ?? []).map((h) => [h.key, h.value]),
);

export default defineConfig({
  preview: { headers: securityHeaders },
  plugins: [
    react(),
    // Kayıt günü okul ağı yavaşlayabilir: site ve son görülen ders verisi internetsiz de açılır.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icons/*.png', 'zorluk.html', 'yer-imi.html'],
      manifest: {
        name: 'Clashless — Bilgi ders programı planlayıcı',
        short_name: 'Clashless',
        lang: 'tr',
        start_url: '/',
        display: 'standalone',
        background_color: '#0b1215',
        theme_color: '#0b1215',
        // Android ve iPhone "ana ekrana ekle" PNG ister (npm run icons ile public/icon.svg'den üretilir).
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg}'],
        navigateFallbackDenylist: [/^\/(zorluk|yer-imi|gizlilik)\.html$/],
        runtimeCaching: [
          {
            // Ders verisi: önce ağ (güncel), ağ yoksa son kaydedilen.
            urlPattern: ({ url }) => url.pathname.startsWith('/data/'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'clashless-data',
              networkTimeoutSeconds: 4, // önbellekten gelince sitede açık uyarı var
              plugins: [
                {
                  // Önbellekten verilen yanıtı işaretle: site "bu cihazda kaydedilen veri" uyarısı gösterir.
                  cachedResponseWillBeUsed: markCachedResponse,
                },
              ],
            },
          },
          {
            // Kendi sunucumuzdaki yazı tipi dosyaları (yalnızca kullanılan karakter kümeleri indirilir)
            urlPattern: ({ url }) => url.pathname.startsWith('/assets/') && url.pathname.endsWith('.woff2'),
            handler: 'CacheFirst',
            options: { cacheName: 'clashless-fonts' },
          },
        ],
      },
    }),
  ],
  // Hata ayrıntısında hangi yapımın çalıştığı görünsün (Vercel commit kimliği; yerelde "yerel").
  define: {
    __BUILD__: JSON.stringify((process.env.VERCEL_GIT_COMMIT_SHA ?? 'yerel').slice(0, 7)),
    // G-103: yapım tarihi (footer'daki sürüm satırı)
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'tools/**/*.test.ts'],
    // G-177: CI'da kapsam raporu; satır kapsamı %85'in altına inerse başarısız.
    coverage: {
      provider: 'v8',
      reporter: ['text-summary'],
      include: ['src/**/*.{ts,tsx}', 'tools/**/*.ts'],
      exclude: ['**/*.test.{ts,tsx}', 'src/test-data/**', 'src/test-setup.ts'],
      thresholds: { lines: 85 },
    },
  },
});
