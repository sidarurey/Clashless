// Tema: varsayılan koyu (pano tasarımı); isteyen açık temayı seçer. Seçim bu cihazda hatırlanır.
export type Theme = 'dark' | 'light';
export const THEME_KEY = 'clashless:tema';

const META_COLOR: Record<Theme, string> = { dark: '#0b1215', light: '#eef3f1' };

/** G-089: kayıtlı seçim; "system" cihazın açık/koyu ayarına uyar. Kayıt yoksa koyu. */
export type ThemeChoice = Theme | 'system';

export function readChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'system' ? v : 'dark';
  } catch {
    return 'dark';
  }
}

export const systemTheme = (): Theme =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark';

export function readTheme(): Theme {
  const c = readChoice();
  return c === 'system' ? systemTheme() : c;
}

/** Temayı sayfa köküne uygular (CSS `:root[data-theme]`) ve telefonun üst çubuk rengini günceller. */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META_COLOR[theme]);
}

export function saveTheme(theme: ThemeChoice): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* depolama kapalı: yalnız bu oturumda geçerli */
  }
}
