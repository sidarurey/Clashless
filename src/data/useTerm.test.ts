import { renderHook, waitFor } from '@testing-library/react';
import { useTerm } from './useTerm.ts';

const term = { id: '2026-1', label: 'Güz', updatedAt: '2026-12-04', courses: [] };

afterEach(() => vi.unstubAllGlobals());

describe('useTerm', () => {
  it('dönem dosyasını yükler ve doğrular', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => term });
    vi.stubGlobal('fetch', fetchMock);
    const { result } = renderHook(() => useTerm('2026-1'));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.term).toEqual(term));
    expect(fetchMock).toHaveBeenCalledWith('/data/2026-1.json', { cache: 'no-store' });
  });

  it('bulunamazsa anlaşılır hata verir', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    const { result } = renderHook(() => useTerm('1999-1'));
    await waitFor(() => expect(result.current.error).toBe('Dönem verisi yüklenemedi (404).'));
  });

  it('boş dönem kimliğinde istek atmaz', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { result } = renderHook(() => useTerm(''));
    expect(result.current).toEqual({ loading: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('useTerm — önbellek ve çevrim dışı (faz 3 I5, M17)', () => {
  it('service worker önbellekten verdiyse fromCache true', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        headers: new Headers({ 'x-clashless-cache': '1' }),
        json: async () => term,
      }),
    );
    const { result } = renderHook(() => useTerm('2026-1'));
    await waitFor(() => expect(result.current.term).toEqual(term));
    expect(result.current.fromCache).toBe(true);
  });

  it('internet yok ve dönem bu cihazda hiç açılmamışsa anlaşılır hata', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const { result } = renderHook(() => useTerm('2026-1'));
    await waitFor(() =>
      expect(result.current.error).toBe(
        'İnternet yok ve bu dönemin verisi bu cihazda daha önce açılmamış. Bağlanınca tekrar dene.',
      ),
    );
  });
});
