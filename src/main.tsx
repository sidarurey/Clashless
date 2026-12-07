import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { stripHash } from './analytics.ts';
import App from './App.tsx';
import { ErrorBoundary } from './ui/ErrorBoundary.tsx';
import { applyTheme, readTheme } from './ui/theme.ts';
import { startTabSync } from './state/tabSync.ts';
// Yazı tipi sitenin kendi içinden: Google'a istek (ve ziyaretçi IP'si) gitmez, CSP 'self' ile uyumlu.
import '@fontsource/schibsted-grotesk/400.css';
import '@fontsource/schibsted-grotesk/500.css';
import '@fontsource/schibsted-grotesk/600.css';
import '@fontsource/schibsted-grotesk/800.css';
import './index.css';

// Kayıtlı tema ilk çizimden önce: açık temayı seçen biri koyu ekran yanıp sönmesi görmesin.
applyTheme(readTheme());
// G-166: başka sekmedeki değişiklik bu sekmeye de yansır.
startTabSync();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
    <Analytics beforeSend={stripHash} />
    {/* Gerçek kullanıcılarda açılış hızı (Web Vitals); çerez yok, adresteki paylaşım verisi (#…) gönderilmez */}
    <SpeedInsights beforeSend={stripHash} />
  </StrictMode>,
);

// Yeni sürüm yüklendiğinde (açık sekme eski kodla kalmasın) kullanıcıya yenileme önerilir.
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
  navigator.serviceWorker.addEventListener('controllerchange', () =>
    window.dispatchEvent(new Event('clashless:update')),
  );
}
