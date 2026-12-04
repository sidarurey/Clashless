import { useStore } from './store.ts';

beforeEach(() => useStore.getState().reset());

describe('Planlarım', () => {
  it('sepeti ve tercihleri adla kaydeder, geri yükler, siler', () => {
    const s = useStore.getState();
    s.setTerm('2026-2');
    s.addCourse('CMPE 351');
    s.setPrefs({ freeDays: [4] });
    s.savePlan('A planı');
    s.removeCourse('CMPE 351');
    s.addCourse('CMPE 321');
    s.savePlan('B planı');
    expect(useStore.getState().savedPlans.map((p) => p.name)).toEqual(['A planı', 'B planı']);
    s.loadPlan('A planı');
    expect(useStore.getState().cart.map((c) => c.courseCode)).toEqual(['CMPE 351']);
    expect(useStore.getState().prefs.freeDays).toEqual([4]);
    s.deletePlan('A planı');
    expect(useStore.getState().savedPlans.map((p) => p.name)).toEqual(['B planı']);
  });

  it('aynı adla kaydetmek planın üzerine yazar', () => {
    const s = useStore.getState();
    s.setTerm('2026-2');
    s.addCourse('A 1');
    s.savePlan('Plan');
    s.addCourse('B 1');
    s.savePlan('Plan');
    expect(useStore.getState().savedPlans).toHaveLength(1);
    expect(useStore.getState().savedPlans[0]!.cart).toHaveLength(2);
  });

  it('başka döneme ait planı yüklemek dönemi de değiştirir', () => {
    const s = useStore.getState();
    s.setTerm('2026-1');
    s.addCourse('A 1');
    s.savePlan('Güz');
    s.setTerm('2026-2');
    s.loadPlan('Güz');
    expect(useStore.getState()).toMatchObject({ termId: '2026-1', cart: [{ courseCode: 'A 1' }] });
  });

  it('öğrenci not metni planlara girmez', () => {
    const s = useStore.getState();
    s.setCurriculum('GİZLİ', true);
    s.savePlan('X');
    expect(JSON.stringify(useStore.getState().savedPlans)).not.toContain('GİZLİ');
  });
});
