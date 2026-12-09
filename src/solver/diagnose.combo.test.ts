import { course, sec } from '../test-data/courses.ts';
import { diagnose } from './diagnose.ts';
import { DEFAULT_PREFS, solve } from './solve.ts';

// G-035, K-020: tek değişiklik yetmezse iki değişiklik önerilir.
describe('iki değişiklikli öneri (G-035)', () => {
  it('iki tercih birlikte gevşeyince program çıkıyorsa önerir', () => {
    // Tek section: Pazartesi 9:00. Hem boş gün (Pzt) hem en erken 10:00 engelliyor.
    const a = course('A 101', [sec('A 101', '01', [[0, [9]]])]);
    const req = {
      courses: [a],
      cart: [{ courseCode: 'A 101', required: true, allowCrossLab: false }],
      prefs: { ...DEFAULT_PREFS, freeDays: [0 as const], earliestHour: 10 },
    };
    expect(solve(req).schedules).toHaveLength(0);
    const d = diagnose(req);
    expect(d.prefSuggestions).toEqual([]);
    expect(d.comboSuggestions?.[0]).toMatchObject({
      change: { freeDays: [], earliestHour: null },
      resultingCount: 1,
    });
    expect(d.comboSuggestions?.[0]?.dropCourse).toBeUndefined();
  });

  it('tek değişiklik yetiyorsa iki değişiklik aranmaz', () => {
    const a = course('A 101', [sec('A 101', '01', [[0, [9]]])]);
    const req = {
      courses: [a],
      cart: [{ courseCode: 'A 101', required: true, allowCrossLab: false }],
      prefs: { ...DEFAULT_PREFS, earliestHour: 10 },
    };
    expect(diagnose(req).comboSuggestions).toEqual([]);
  });
});
