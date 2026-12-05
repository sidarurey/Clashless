import { DEFAULT_PREFS } from '../solver/solve.ts';
import { useStore } from './store.ts';

beforeEach(() => useStore.getState().reset());

describe('store', () => {
  it('varsayılan tercihler', () => {
    expect(useStore.getState().prefs).toEqual(DEFAULT_PREFS);
    expect(DEFAULT_PREFS).toEqual({
      freeDays: [],
      earliestHour: null,
      latestHour: null,
      minimizeGaps: true,
      maxConflictHours: 0,
      blocked: [],
      lunchBreak: false,
      fewerDays: false,
    });
  });

  it('aynı dersi iki kez eklemez; eklenen ders varsayılan zorunludur', () => {
    const s = useStore.getState();
    s.addCourse('CMPE 351');
    s.addCourse('CMPE 351');
    expect(useStore.getState().cart).toEqual([
      { courseCode: 'CMPE 351', required: true, allowCrossLab: false },
    ]);
  });

  it('zorunluluk, çapraz lab, sabitleme ve hariç tutma', () => {
    const s = useStore.getState();
    s.addCourse('CMPE 351');
    s.toggleRequired('CMPE 351');
    s.setAllowCrossLab('CMPE 351', true);
    s.pinSection('CMPE 351', 'CMPE 351.02');
    s.excludeSection('CMPE 351', 'CMPE 351.01');
    expect(useStore.getState().cart[0]).toEqual({
      courseCode: 'CMPE 351',
      required: false,
      allowCrossLab: true,
      pinnedSectionIds: ['CMPE 351.02'],
      excludedSectionIds: ['CMPE 351.01'],
    });
    s.pinSection('CMPE 351', 'CMPE 351.02'); // ikinci kez = kaldır
    expect(useStore.getState().cart[0]!.pinnedSectionIds).toEqual([]);
  });

  it('dersi çıkarır', () => {
    const s = useStore.getState();
    s.addCourse('A 1');
    s.addCourse('B 2');
    s.removeCourse('A 1');
    expect(useStore.getState().cart.map((c) => c.courseCode)).toEqual(['B 2']);
  });

  it('dönem değişince sepet boşalır', () => {
    const s = useStore.getState();
    s.addCourse('A 1');
    s.setTerm('2027-1');
    expect(useStore.getState()).toMatchObject({ termId: '2027-1', cart: [] });
  });

  it('localStorage erişilemezse çökmez', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceeded');
    });
    expect(() => useStore.getState().addCourse('Z 9')).not.toThrow();
    spy.mockRestore();
  });
});

describe('store — öğrenci durumu', () => {
  it("hatırla kapalıyken müfredat localStorage'a yazılmaz", () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem');
    useStore.getState().setCurriculum('GİZLİ-NOT', false);
    const written = spy.mock.calls.map((c) => String(c[1])).join('');
    expect(written).not.toContain('GİZLİ-NOT');
    expect(useStore.getState().curriculumText).toBe('GİZLİ-NOT');
    spy.mockRestore();
  });

  it('hatırla açıkken yazılır, "Verilerimi sil" siler', () => {
    useStore.getState().setCurriculum('NOT-1', true);
    expect(localStorage.getItem('clashless:v1')).toContain('NOT-1');
    useStore.getState().clearStatus();
    expect(useStore.getState().curriculumText).toBe('');
    expect(localStorage.getItem('clashless:v1') ?? '').not.toContain('NOT-1');
  });
});
