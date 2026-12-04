// Faz 2 incelemesi regresyon testleri (I3–I6).
import type { Course, CourseDetail } from './data/schema.ts';
import { workloadPercentiles } from './difficulty/estimate.ts';
import { diagnose } from './solver/diagnose.ts';
import { DEFAULT_PREFS, solve, type CartItem } from './solver/solve.ts';
import { parseCurriculum } from './student/parseCurriculum.ts';
import { gradeState } from './student/status.ts';
import { course, sec } from './test-data/courses.ts';

const item = (courseCode: string, required = true): CartItem => ({
  courseCode,
  required,
  allowCrossLab: false,
});

describe('I3 — bırakma önerileri zorunlu dersleri de kapsar', () => {
  it('iki zorunlu ders çakışınca ikisini de bırakma önerisi olarak verir', () => {
    const X = course('X 101', [sec('X 101', '01', [[1, [10]]])]);
    const Y = course('Y 101', [sec('Y 101', '01', [[1, [10]]])]);
    const d = diagnose({ courses: [X, Y], cart: [item('X 101'), item('Y 101')], prefs: DEFAULT_PREFS });
    expect(d.dropSuggestions).toEqual([
      { courseCode: 'X 101', resultingCount: 1, required: true },
      { courseCode: 'Y 101', resultingCount: 1, required: true },
    ]);
  });
});

describe('I4 — sonuç sınırı aşılınca truncated doğru', () => {
  it('216 program varken 200 döner ve truncated true', () => {
    // 3 ders × 6 çakışmasız section = 216 program
    const mk = (code: string, day: 0 | 1 | 2) =>
      course(
        code,
        [9, 10, 11, 12, 13, 14].map((h, i) => sec(code, `0${i + 1}`, [[day, [h]]])),
      );
    const courses = [mk('A 101', 0), mk('B 101', 1), mk('C 101', 2)];
    const r = solve({ courses, cart: courses.map((c) => item(c.code)), prefs: DEFAULT_PREFS });
    expect(r.schedules).toHaveLength(200);
    expect(r.truncated).toBe(true);
  });

  it('tüm programlar sığınca truncated false', () => {
    const A = course('A 101', [sec('A 101', '01', [[0, [9]]]), sec('A 101', '02', [[1, [9]]])]);
    const r = solve({ courses: [A], cart: [item('A 101')], prefs: DEFAULT_PREFS });
    expect(r.truncated).toBe(false);
  });
});

describe('I5 — eşit ders yükü eşit yüzdelik', () => {
  it('aynı yükteki dersler sıradan bağımsız aynı yüzdeliği alır', () => {
    const d = (h: number): CourseDetail => ({
      ects: 6,
      year: 1,
      theoryHours: 3,
      practiceHours: 0,
      workloadHours: h,
      assessment: [],
      prereqCodes: [],
      weeklyTopics: [],
    });
    const c = (code: string, h: number): Course => ({ ...course(code, []), detail: d(h) });
    const p = workloadPercentiles([c('A', 150), c('B', 150), c('C', 150), c('D', 100)]);
    expect(p.get('A')).toBe(p.get('B'));
    expect(p.get('B')).toBe(p.get('C'));
    expect(p.get('D')).toBe(0);
  });
});

describe('I6 — muafiyet/geçti notları ve ondalık kredi', () => {
  it.each(['EX', 'S', 'P', 'T', 'MUAF'])('%s → geçti (tekrar alınamaz)', (g) =>
    expect(gradeState(g)).toBe('passed-locked'),
  );
  it.each(['U', 'NA'])('%s → kaldı', (g) => expect(gradeState(g)).toBe('failed'));
  it('"7,5" kredili satır atlanmaz', () => {
    const rows = parseCurriculum('1. YIL / GÜZ\nMATH 101\t7,5\t2024/Güz\tMATH 101\tB\t\t\n');
    expect(rows).toHaveLength(1);
    expect(rows[0]!.credits).toBe(7.5);
  });
});

describe('M2 — limit 0 çökmez', () => {
  it('limit 0 en az 1 sayılır', () => {
    const A = course('A 101', [sec('A 101', '01', [[0, [9]]])]);
    expect(
      solve({ courses: [A], cart: [item('A 101')], prefs: DEFAULT_PREFS, limit: 0 }).schedules,
    ).toHaveLength(1);
  });
});
