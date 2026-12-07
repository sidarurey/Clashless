import { refreshData } from './refreshData.ts';

describe('refreshData (G-095)', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('veri önbelleğini siler ve yeniler', async () => {
    const del = vi.fn(async () => true);
    vi.stubGlobal('caches', { delete: del });
    const reload = vi.fn();
    await refreshData(reload);
    expect(del).toHaveBeenCalledWith('clashless-data');
    expect(reload).toHaveBeenCalled();
  });
  it('önbellek hata verse de yeniler', async () => {
    vi.stubGlobal('caches', { delete: () => Promise.reject(new Error('x')) });
    const reload = vi.fn();
    await refreshData(reload);
    expect(reload).toHaveBeenCalled();
  });
});
