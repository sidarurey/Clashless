import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { stripHash } from './analytics.ts';
import App from './App.tsx';
import { ErrorBoundary } from './ui/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
    <Analytics beforeSend={stripHash} />
  </StrictMode>,
);

// Yeni sürüm yüklendiğinde (açık sekme eski kodla kalmasın) kullanıcıya yenileme önerilir.
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
  navigator.serviceWorker.addEventListener('controllerchange', () =>
    window.dispatchEvent(new Event('clashless:update')),
  );
}
