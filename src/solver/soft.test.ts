import { course, sec } from '../test-data/courses.ts';
import { decodeState, encodeState } from '../state/urlState.ts';
import { DEFAULT_PREFS, solve } from './solve.ts';

// K-046: "mümkünse" tercih eleme yapmaz, puanı kötüleştirir.
const a = course('A 101', [sec('A 101', '01', [[0, [9]]]), sec('A 101', '02', [[1, [9]]])]);
const only = course('B 101', [sec('B 101', '01', [[0, [10]]])]);
const cart = (codes: string[]) => codes.map((c) => ({ courseCode: c, required: true, allowCrossLab: false }));

describe('esnek tercih (K-046)', () => {
  it("kesin boş gün uymayan section'ı eler; mümkünse olunca program çıkar", () => {
    const prefs = { ...DEFAULT_PREFS, freeDays: [0 as const] };
    expect(solve({ courses: [only], cart: cart(['B 101']), prefs }).schedules).toHaveLength(0);
    const soft = solve({
      courses: [only],
      cart: cart(['B 101']),
      prefs: { ...prefs, soft: { freeDays: true } },
    });
    expect(soft.schedules).toHaveLength(1);
  });
  it('mümkünse: uyan program önce gelir', () => {
    const prefs = { ...DEFAULT_PREFS, freeDays: [0 as const], soft: { freeDays: true } };
    const r = solve({ courses: [a], cart: cart(['A 101']), prefs });
    expect(r.schedules.map((s) => s.options[0]!.sectionIds[0])).toEqual(['A 101.02', 'A 101.01']);
  });
  it('mümkünse saat sınırı: ihlal eden sona', () => {
    const prefs = { ...DEFAULT_PREFS, earliestHour: 10, soft: { hours: true } };
    const b = course('C 101', [sec('C 101', '01', [[0, [9]]]), sec('C 101', '02', [[0, [11]]])]);
    const r = solve({ courses: [b], cart: cart(['C 101']), prefs });
    expect(r.schedules.map((s) => s.options[0]!.sectionIds[0])).toEqual(['C 101.02', 'C 101.01']);
  });
  it('paylaşım linkinde taşınır', () => {
    const prefs = { ...DEFAULT_PREFS, soft: { lunch: true, blocked: true } };
    const back = decodeState(encodeState({ termId: 't', cart: [], prefs }), new Set());
    expect(back?.state.prefs.soft).toEqual({ lunch: true, blocked: true });
  });
});
