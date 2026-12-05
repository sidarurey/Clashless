// Tema: varsayılan koyu (pano tasarımı); isteyen açık temayı seçer. Seçim bu cihazda hatırlanır.
export type Theme = 'dark' | 'light';
export const THEME_KEY = 'clashless:tema';

const META_COLOR: Record<Theme, string> = { dark: '#0b1215', light: '#eef3f1' };

export function readTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

/** Temayı sayfa köküne uygular (CSS `:root[data-theme]`) ve telefonun üst çubuk rengini günceller. */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META_COLOR[theme]);
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* depolama kapalı: yalnız bu oturumda geçerli */
  }
}
