import { course, sec } from '../test-data/courses.ts';
import { diagnose } from './diagnose.ts';
import { emptyMask } from './masks.ts';
import { DEFAULT_PREFS, overConsecutive, solve } from './solve.ts';

describe('arka arkaya en fazla N saat (K-014)', () => {
  it('overConsecutive ardışık blok uzunluğunu ölçer', () => {
    const m = emptyMask();
    m[0] = 0b0111; // 3 ardışık saat
    expect(overConsecutive(m, 3)).toBe(false);
    expect(overConsecutive(m, 2)).toBe(true);
    m[0] = 0b1011; // 2 + 1
    expect(overConsecutive(m, 2)).toBe(false);
  });

  it('çözücü sınırı aşan programı elemez, aşmayanı seçer', () => {
    const a = course('A 101', [sec('A 101', '01', [[0, [9, 10]]])]);
    const b = course('B 101', [sec('B 101', '01', [[0, [11]]]), sec('B 101', '02', [[0, [13]]])]);
    const cart = [a, b].map((c) => ({ courseCode: c.code, required: true, allowCrossLab: false }));
    const r = solve({ courses: [a, b], cart, prefs: { ...DEFAULT_PREFS, maxConsecutive: 2 } });
    expect(r.schedules.length).toBeGreaterThan(0);
    for (const s of r.schedules)
      expect(s.options.find((o) => o.courseCode === 'B 101')!.sectionIds).toEqual(['B 101.02']);
  });

  it('hiç uyan yoksa tanı sınırı kaldırmayı önerir', () => {
    const a = course('A 101', [sec('A 101', '01', [[0, [9, 10, 11]]])]);
    const cart = [{ courseCode: 'A 101', required: true, allowCrossLab: false }];
    const req = { courses: [a], cart, prefs: { ...DEFAULT_PREFS, maxConsecutive: 2 } };
    expect(solve(req).schedules).toHaveLength(0);
    const d = diagnose(req);
    expect(d.prefSuggestions.map((p) => p.label)).toContain('Arka arkaya ders sınırını kaldır');
  });
});
