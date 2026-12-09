import type { Course } from '../data/schema.ts';
import { course, sec } from '../test-data/courses.ts';
import { diagnose } from './diagnose.ts';
import { DEFAULT_PREFS, solve } from './solve.ts';

// K-016: arada mola olmadan kampüs değişimi sert kısıt olabilir.
const a = course('A 101', [sec('A 101', '01', [[0, [9]]], 'S-E1 101')]);
const b: Course = course('B 101', [
  sec('B 101', '01', [[0, [10]]], 'D-201'),
  sec('B 101', '02', [[0, [12]]], 'D-201'),
]);
const cart = [a, b].map((c) => ({ courseCode: c.code, required: true, allowCrossLab: false }));

describe('kampüs geçiş molası (K-016)', () => {
  it('açıkken molasız kampüs değişen program elenir', () => {
    const r = solve({ courses: [a, b], cart, prefs: { ...DEFAULT_PREFS, campusBuffer: true } });
    expect(r.schedules.length).toBeGreaterThan(0);
    for (const s of r.schedules)
      expect(s.options.find((o) => o.courseCode === 'B 101')!.sectionIds).toEqual(['B 101.02']);
  });
  it('kapalıyken iki seçenek de gelir', () => {
    const r = solve({ courses: [a, b], cart, prefs: DEFAULT_PREFS });
    expect(r.schedules).toHaveLength(2);
  });
  it('hiç uyan yoksa tanı şartı kapatmayı önerir', () => {
    const only = course('B 101', [sec('B 101', '01', [[0, [10]]], 'D-201')]);
    const req = { courses: [a, only], cart, prefs: { ...DEFAULT_PREFS, campusBuffer: true } };
    expect(solve(req).schedules).toHaveLength(0);
    expect(diagnose(req).prefSuggestions.map((p) => p.label)).toContain('Kampüs geçiş molası şartını kapat');
  });
});
