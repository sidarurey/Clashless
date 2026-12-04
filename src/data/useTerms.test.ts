import { renderHook, waitFor } from '@testing-library/react';
import { useTerms } from './useTerms.ts';

afterEach(() => vi.unstubAllGlobals());

describe('useTerms', () => {
  it('önbellekten geldiyse fromCache true', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        headers: new Headers({ 'x-clashless-cache': '1' }),
        json: async () => [{ id: '2026-1', label: 'G', updatedAt: 'x' }],
      }),
    );
    const { result } = renderHook(() => useTerms());
    await waitFor(() => expect(result.current.terms).toHaveLength(1));
    expect(result.current.fromCache).toBe(true);
  });
  it('çevrim dışı hata mesajı anlaşılır', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const { result } = renderHook(() => useTerms());
    await waitFor(() => expect(result.current.error).toMatch(/^İnternet yok/));
  });
});
