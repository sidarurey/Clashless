import { useEffect, useState } from 'react';
import { tip } from './tip.ts';
import { applyTheme, readChoice, readTheme, saveTheme, systemTheme, type Theme } from './theme.ts';

/** Üst banttaki tema düğmesi: yazısı geçilecek temayı söyler ("Açık tema" / "Koyu tema"). */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(readTheme);
  const [followsSystem, setFollowsSystem] = useState(() => readChoice() === 'system');
  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  // G-089: sisteme uyarken cihaz ayarı değişince tema da değişir
  useEffect(() => {
    if (!followsSystem || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const on = () => {
      const t = systemTheme();
      applyTheme(t);
      setTheme(t);
    };
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, [followsSystem]);
  return (
    <>
      <button
        type="button"
        className="theme-toggle"
        {...tip(next === 'light' ? 'Açık renklere geçer' : 'Koyu renklere geçer')}
        onClick={() => {
          applyTheme(next);
          saveTheme(next);
          setTheme(next);
          setFollowsSystem(false);
        }}
      >
        <span aria-hidden="true">{next === 'light' ? '☀' : '☾'}</span>
        <span className="theme-label">{next === 'light' ? 'Açık tema' : 'Koyu tema'}</span>
      </button>
      {!followsSystem && (
        <button
          type="button"
          className="theme-toggle theme-system"
          aria-label="Cihaz temasına uy"
          {...tip('Cihazının açık/koyu ayarını izler')}
          onClick={() => {
            const t = systemTheme();
            applyTheme(t);
            saveTheme('system');
            setTheme(t);
            setFollowsSystem(true);
          }}
        >
          <span aria-hidden="true">◐</span>
        </button>
      )}
    </>
  );
}
