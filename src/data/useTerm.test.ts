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
    expect(fetchMock).toHaveBeenCalledWith('/data/2026-1.json');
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
