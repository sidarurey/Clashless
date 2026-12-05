import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InstallHint } from './InstallHint.tsx';

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('InstallHint', () => {
  it('masaüstünde (yükleme olayı yok, iPhone değil) görünmez', () => {
    render(<InstallHint />);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('Android: yükleme olayı gelince "Yükle" çıkar, tıklayınca pencereyi açar ve bir daha göstermez', async () => {
    render(<InstallHint />);
    const prompt = vi.fn().mockResolvedValue(undefined);
    act(() => {
      const e = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt });
      window.dispatchEvent(e);
    });
    await userEvent.click(screen.getByRole('button', { name: 'Yükle' }));
    expect(prompt).toHaveBeenCalled();
    expect(screen.queryByRole('status')).toBeNull();
    expect(localStorage.getItem('clashless:install-hint')).toBe('kapat');
  });

  it('iPhone: Ana Ekrana Ekle tarifi; kapatılınca gizlenir', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
    );
    render(<InstallHint />);
    expect(screen.getByRole('status')).toHaveTextContent('Ana Ekrana Ekle');
    await userEvent.click(screen.getByRole('button', { name: 'Kapat' }));
    expect(screen.queryByRole('status')).toBeNull();
  });
});
