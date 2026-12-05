import { useState } from 'react';
import { applyTheme, readTheme, saveTheme, type Theme } from './theme.ts';

/** Üst banttaki tema düğmesi: yazısı geçilecek temayı söyler ("Açık tema" / "Koyu tema"). */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(readTheme);
  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => {
        applyTheme(next);
        saveTheme(next);
        setTheme(next);
      }}
    >
      <span aria-hidden="true">{next === 'light' ? '☀' : '☾'}</span>
      <span className="theme-label">{next === 'light' ? 'Açık tema' : 'Koyu tema'}</span>
    </button>
  );
}
