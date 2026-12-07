import { useStore } from './store.ts';

describe('saveSchedulePlan (G-052)', () => {
  beforeEach(() => useStore.getState().reset());
  it("programın section'larını sabitlenmiş olarak plan kaydeder; sepet değişmez", () => {
    const s = useStore.getState();
    s.addCourse('CMPE 351', true);
    s.addCourse('CMPE 321', true);
    useStore
      .getState()
      .saveSchedulePlan('Favori 1', [
        { courseCode: 'CMPE 351', sectionIds: ['CMPE 351.01', 'CMPE 351.01/0101'] },
      ]);
    const st = useStore.getState();
    const plan = st.savedPlans.find((p) => p.name === 'Favori 1')!;
    expect(plan.cart.find((i) => i.courseCode === 'CMPE 351')?.pinnedSectionIds).toEqual([
      'CMPE 351.01',
      'CMPE 351.01/0101',
    ]);
    expect(plan.cart.find((i) => i.courseCode === 'CMPE 321')?.pinnedSectionIds ?? []).toEqual([]);
    expect(st.cart.find((i) => i.courseCode === 'CMPE 351')?.pinnedSectionIds ?? []).toEqual([]);
  });
});
