import { beforeEach, describe, expect, it } from 'vitest';
import { useStore } from './store.ts';

describe('sepet: kilitle, temizle, geri al', () => {
  beforeEach(() => {
    useStore.getState().reset();
    useStore.getState().addCourse('AA 101');
    useStore.getState().addCourse('BB 101', false);
  });

  it("lockSchedule programdaki derslerin section'larını sabitler, unlockAll kaldırır", () => {
    useStore.getState().lockSchedule([{ courseCode: 'AA 101', sectionIds: ['AA 101.02', 'AA 101.02/0201'] }]);
    const cart = useStore.getState().cart;
    expect(cart[0]!.pinnedSectionIds).toEqual(['AA 101.02', 'AA 101.02/0201']);
    expect(cart[1]!.pinnedSectionIds).toBeUndefined();
    useStore.getState().unlockAll();
    expect(useStore.getState().cart.every((i) => (i.pinnedSectionIds ?? []).length === 0)).toBe(true);
  });

  it('clearCart boşaltır, setCart önceki sepeti geri koyar', () => {
    const before = useStore.getState().cart;
    useStore.getState().clearCart();
    expect(useStore.getState().cart).toEqual([]);
    useStore.getState().setCart(before);
    expect(useStore.getState().cart).toEqual(before);
  });
});
