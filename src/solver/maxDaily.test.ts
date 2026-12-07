// G-029: günde en fazla N saat ders.
import { course, sec } from '../test-data/courses.ts';
import { decodeState, encodeState } from '../state/urlState.ts';
import { diagnose } from './diagnose.ts';
import { DEFAULT_PREFS, solve } from './solve.ts';

const cart = (codes: string[]) =>
  codes.map((courseCode) => ({ courseCode, required: true, allowCrossLab: false }));
const A = course('AA 101', [sec('AA 101', '01', [[0, [9, 10, 11]]])]);
const B = course('BB 101', [sec('BB 101', '01', [[0, [13, 14]]]), sec('BB 101', '02', [[1, [13, 14]]])]);

describe('günlük ders saati sınırı (G-029)', () => {
  it('sınırı aşan gün elenir', () => {
    const req = { courses: [A, B], cart: cart(['AA 101', 'BB 101']) };
    const off = solve({ ...req, prefs: DEFAULT_PREFS });
    expect(off.schedules.length).toBe(2);
    const on = solve({ ...req, prefs: { ...DEFAULT_PREFS, maxDailyHours: 4 } });
    expect(on.schedules.map((s) => s.options[1]!.sectionIds)).toEqual([['BB 101.02']]);
  });

  it('hiç sığmazsa teşhis sınırı kaldırmayı önerir', () => {
    const req = { courses: [A], cart: cart(['AA 101']), prefs: { ...DEFAULT_PREFS, maxDailyHours: 2 } };
    expect(solve(req).schedules).toEqual([]);
    expect(diagnose(req).prefSuggestions.map((p) => p.change)).toContainEqual({ maxDailyHours: null });
  });

  it('paylaşım linkinde korunur', () => {
    const r = decodeState(
      encodeState({ termId: 't', cart: [], prefs: { ...DEFAULT_PREFS, maxDailyHours: 5 } }),
      new Set(),
    );
    expect(r?.state.prefs.maxDailyHours).toBe(5);
  });
});
