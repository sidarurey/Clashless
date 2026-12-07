// G-030: "Haftada en az bir boş gün" — hangi gün olursa.
import { course, sec } from '../test-data/courses.ts';
import { encodeState, decodeState } from '../state/urlState.ts';
import { diagnose } from './diagnose.ts';
import { DEFAULT_PREFS, solve } from './solve.ts';

const day = (code: string, d: 0 | 1 | 2 | 3 | 4) => course(code, [sec(code, '01', [[d, [9]]])]);
const cart = (codes: string[]) =>
  codes.map((courseCode) => ({ courseCode, required: true, allowCrossLab: false }));

describe('en az bir boş gün (G-030)', () => {
  it('beş günü de dolduran program elenir; boş gün bırakan seçilir', () => {
    const flex = course('EE 101', [sec('EE 101', '01', [[4, [9]]]), sec('EE 101', '02', [[0, [10]]])]);
    const courses = [day('AA 101', 0), day('BB 101', 1), day('CC 101', 2), day('DD 101', 3), flex];
    const codes = courses.map((c) => c.code);
    const off = solve({ courses, cart: cart(codes), prefs: DEFAULT_PREFS });
    expect(off.schedules.some((s) => s.options.some((o) => o.sectionIds.includes('EE 101.01')))).toBe(true);
    const on = solve({ courses, cart: cart(codes), prefs: { ...DEFAULT_PREFS, anyFreeDay: true } });
    expect(on.schedules.length).toBeGreaterThan(0);
    for (const s of on.schedules)
      expect(s.options.find((o) => o.courseCode === 'EE 101')!.sectionIds).toEqual(['EE 101.02']);
  });

  it('boş gün mümkün değilse tercih sebep olarak gösterilir', () => {
    const courses = [
      day('AA 101', 0),
      day('BB 101', 1),
      day('CC 101', 2),
      day('DD 101', 3),
      day('EE 101', 4),
    ];
    const req = {
      courses,
      cart: cart(courses.map((c) => c.code)),
      prefs: { ...DEFAULT_PREFS, anyFreeDay: true },
    };
    expect(solve(req).schedules).toEqual([]);
    expect(diagnose(req).prefSuggestions.map((p) => p.change)).toContainEqual({ anyFreeDay: false });
  });

  it('paylaşım linkinde korunur', () => {
    const prefs = { ...DEFAULT_PREFS, anyFreeDay: true };
    const r = decodeState(encodeState({ termId: 't', cart: [], prefs }), new Set());
    expect(r?.state.prefs.anyFreeDay).toBe(true);
  });
});
