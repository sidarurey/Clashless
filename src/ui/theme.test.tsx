// Tema: varsayılan koyu; isteyen açık temaya geçer, seçim bu cihazda hatırlanır (depolama kapalıysa da çalışır).
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { applyTheme, readTheme, THEME_KEY } from './theme.ts';
import { ThemeToggle } from './ThemeToggle.tsx';

describe('tema', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('varsayılan koyu; kayıtlı seçim okunur, bozuk değer koyuya döner', () => {
    expect(readTheme()).toBe('dark');
    localStorage.setItem(THEME_KEY, 'light');
    expect(readTheme()).toBe('light');
    localStorage.setItem(THEME_KEY, 'mor');
    expect(readTheme()).toBe('dark');
  });

  it('applyTheme sayfa köküne yazar', () => {
    applyTheme('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    applyTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('düğme temayı değiştirir, hatırlar ve yazısı yapacağı işi söyler', async () => {
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole('button', { name: 'Açık tema' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
    await userEvent.click(screen.getByRole('button', { name: 'Koyu tema' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
  });

  it('cihaz temasına uy: kaydeder, cihaz ayarını uygular, düğme gizlenir (G-089)', async () => {
    const mm = vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    vi.stubGlobal('matchMedia', mm);
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole('button', { name: 'Cihaz temasına uy' }));
    expect(localStorage.getItem(THEME_KEY)).toBe('system');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(readTheme()).toBe('light');
    expect(screen.queryByRole('button', { name: 'Cihaz temasına uy' })).toBeNull();
    vi.unstubAllGlobals();
  });

  it('depolama kapalıysa da tema değişir', async () => {
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('kapalı');
    });
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole('button', { name: 'Açık tema' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    set.mockRestore();
  });
});
