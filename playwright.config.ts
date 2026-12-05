import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run build && npx tsx e2e/prepare-data.ts && npx vite preview --port 4173 --strictPort',
    port: 4173,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    // Küçük telefon (iPhone SE 1. nesil genişliği): taşma ve dokunma alanları en dar ekranda da doğru olmalı.
    {
      name: 'small',
      use: { ...devices['Pixel 7'], viewport: { width: 320, height: 568 } },
      testMatch: /mobile\.spec\.ts/,
    },
  ],
});
