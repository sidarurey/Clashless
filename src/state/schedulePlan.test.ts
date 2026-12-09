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

describe('copyPlan (K-080)', () => {
  beforeEach(() => useStore.getState().reset());
  it('"(kopya)" ve sonra "(kopya 2)" adıyla kopyalar', () => {
    useStore.getState().addCourse('CMPE 351', true);
    useStore.getState().savePlan('A planı');
    useStore.getState().copyPlan('A planı');
    useStore.getState().copyPlan('A planı');
    const names = useStore.getState().savedPlans.map((p) => p.name);
    expect(names).toEqual(['A planı', 'A planı (kopya)', 'A planı (kopya 2)']);
    expect(useStore.getState().savedPlans[1]!.cart).toEqual(useStore.getState().savedPlans[0]!.cart);
  });
});

describe('moveOptional (G-033)', () => {
  beforeEach(() => useStore.getState().reset());
  it('isteğe bağlı dersleri birbirine göre taşır, zorunluları atlar', () => {
    const s = useStore.getState();
    s.addCourse('A', false);
    s.addCourse('Z', true);
    s.addCourse('B', false);
    useStore.getState().moveOptional('B', -1);
    expect(useStore.getState().cart.map((i) => i.courseCode)).toEqual(['B', 'Z', 'A']);
    useStore.getState().moveOptional('B', -1);
    expect(useStore.getState().cart.map((i) => i.courseCode)).toEqual(['B', 'Z', 'A']);
  });
});
