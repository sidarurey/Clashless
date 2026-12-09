import { STORAGE_KEY, useStore } from './store.ts';
import { startTabSync } from './tabSync.ts';

describe('çoklu sekme (G-166)', () => {
  it('başka sekmenin kaydı gelince durum yeniden okunur', async () => {
    useStore.getState().reset();
    const stop = startTabSync();
    const other = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{"state":{},"version":0}');
    other.state = {
      ...other.state,
      cart: [{ courseCode: 'CMPE 351', required: true, allowCrossLab: false }],
    };
    const value = JSON.stringify(other);
    localStorage.setItem(STORAGE_KEY, value);
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: value }));
    await vi.waitFor(() => expect(useStore.getState().cart.map((i) => i.courseCode)).toEqual(['CMPE 351']));
    stop();
  });
});
