// Kayıt modu açıkken ekran kararmasın: destekleniyorsa Wake Lock istenir, kapanınca bırakılır; yoksa sessiz.
import { renderHook } from '@testing-library/react';
import { useWakeLock } from './wakeLock.ts';

describe('useWakeLock', () => {
  afterEach(() => Reflect.deleteProperty(navigator, 'wakeLock'));

  it('açılınca ister, kapanınca bırakır', async () => {
    const release = vi.fn().mockResolvedValue(undefined);
    const request = vi.fn().mockResolvedValue({ release, released: false });
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } });
    const { unmount } = renderHook(() => useWakeLock());
    await vi.waitFor(() => expect(request).toHaveBeenCalledWith('screen'));
    unmount();
    await vi.waitFor(() => expect(release).toHaveBeenCalled());
  });

  it('sayfa yeniden görünür olunca kilidi yeniden ister', async () => {
    const request = vi.fn().mockResolvedValue({ release: vi.fn(), released: true });
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } });
    renderHook(() => useWakeLock());
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1));
    // jsdom varsayılanı görünür değil: tarayıcıdaki "sekmeye geri dönüldü" durumunu taklit et.
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  });

  it('desteklenmiyorsa ya da istek reddedilirse hata atmaz', async () => {
    expect(() => renderHook(() => useWakeLock()).unmount()).not.toThrow();
    const request = vi.fn().mockRejectedValue(new Error('izin yok'));
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } });
    const { unmount } = renderHook(() => useWakeLock());
    await vi.waitFor(() => expect(request).toHaveBeenCalled());
    expect(() => unmount()).not.toThrow();
  });
});
