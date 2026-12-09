import { course, sec } from '../test-data/courses.ts';
import { decodeState, encodeState } from '../state/urlState.ts';
import { diagnose } from './diagnose.ts';
import { DEFAULT_PREFS, solve } from './solve.ts';

// K-018: gün bazında saat aralığı
const a = course('A 101', [sec('A 101', '01', [[0, [9]]]), sec('A 101', '02', [[0, [14]]])]);
const cart = [{ courseCode: 'A 101', required: true, allowCrossLab: false }];

describe('gün gün saat aralığı (K-018)', () => {
  it('yalnız o günde sınır uygular', () => {
    const r = solve({
      courses: [a],
      cart,
      prefs: { ...DEFAULT_PREFS, dayHours: [{ day: 0, from: 10, to: null }] },
    });
    expect(r.schedules.map((s) => s.options[0]!.sectionIds[0])).toEqual(['A 101.02']);
    const other = solve({
      courses: [a],
      cart,
      prefs: { ...DEFAULT_PREFS, dayHours: [{ day: 1, from: 10, to: null }] },
    });
    expect(other.schedules).toHaveLength(2);
  });
  it('en geç sınırı: o saat ve sonrası yok', () => {
    const r = solve({
      courses: [a],
      cart,
      prefs: { ...DEFAULT_PREFS, dayHours: [{ day: 0, from: null, to: 14 }] },
    });
    expect(r.schedules.map((s) => s.options[0]!.sectionIds[0])).toEqual(['A 101.01']);
  });
  it('hiç uyan yoksa tanı kaldırmayı önerir', () => {
    const req = {
      courses: [a],
      cart,
      prefs: { ...DEFAULT_PREFS, dayHours: [{ day: 0 as const, from: 10, to: 14 }] },
    };
    expect(solve(req).schedules).toHaveLength(0);
    expect(diagnose(req).prefSuggestions.map((p) => p.label)).toContain('Gün gün saat aralıklarını kaldır');
  });
  it('paylaşım linkinde gider gelir', () => {
    const dayHours = [{ day: 2 as const, from: 11, to: null }];
    const hash = encodeState({ termId: 't', cart: [], prefs: { ...DEFAULT_PREFS, dayHours } });
    expect(decodeState(hash, new Set())?.state.prefs.dayHours).toEqual(dayHours);
  });
});
