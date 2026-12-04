// Faz 1 incelemesinde bulunan hataların regresyon testleri (I1–I3).
import type { Course, Day } from '../data/schema.ts';
import { course, sec } from '../test-data/courses.ts';
import { buildOptions } from './options.ts';
import { scoreSchedule } from './score.ts';
import { DEFAULT_PREFS, solve, type CartItem } from './solve.ts';
import { orMask, overlapCount, emptyMask } from './masks.ts';

const req = (codes: string[], required = true): CartItem[] =>
  codes.map((courseCode) => ({ courseCode, required, allowCrossLab: false }));

describe('I1 — çapraz lab kendi teorisiyle çakışamaz', () => {
  it('teorisiyle çakışan çapraz lab seçeneği üretilmez', () => {
    const A = course('A 101', [
      sec('A 101', '01', [[0, [9, 10]]]),
      sec('A 101', '01/0101', [[2, [9]]]),
      sec('A 101', '02', [[2, [9, 10]]]),
      sec('A 101', '02/0201', [[3, [9]]]),
    ]);
    const ids = buildOptions(A, { allowCrossLab: true }).map((o) => o.sectionIds.join('+'));
    expect(ids).not.toContain('A 101.02+A 101.01/0101');
    expect(ids).toContain('A 101.01+A 101.01/0101');
  });
});

describe('I2 — bütçe, isteğe bağlı ders bırakmayı engellememeli', () => {
  it('her şeyle çakışan isteğe bağlı ders bırakılınca sonuç döner', () => {
    const courses: Course[] = [];
    for (let i = 0; i < 11; i++) {
      const code = `R ${100 + i}`;
      // 4 çakışmasız seçenek: her ders kendi saat diliminde, 4 farklı gün
      courses.push(
        course(
          code,
          [0, 1, 2, 3].map((d) => sec(code, `0${d + 1}`, [[d as Day, [9 + (i % 13)]]])),
        ),
      );
    }
    courses.push(course('ANCHOR 1', [sec('ANCHOR 1', '01', [[4, [9, 10, 11, 12, 13, 14]]])]));
    courses.push(
      course(
        'Q 1',
        [1, 2, 3, 4, 5, 6].map((n) => sec('Q 1', `0${n}`, [[4, [8 + n]]])),
      ),
    );
    const cart = [
      ...req(courses.slice(0, 12).map((c) => c.code)),
      { courseCode: 'Q 1', required: false, allowCrossLab: false },
    ];
    const r = solve({ courses, cart, prefs: DEFAULT_PREFS });
    expect(r.schedules.length).toBeGreaterThan(0);
    expect(r.schedules[0]!.droppedCourses).toEqual(['Q 1']);
  });
});

describe('I3 — çakışma modu en iyi programları kaçırmamalı', () => {
  function randomCourses(n: number, seed0: number): Course[] {
    let seed = seed0;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    const out: Course[] = [];
    for (let i = 0; i < n; i++) {
      const code = `R ${100 + i}`;
      const sections = [];
      for (let s = 1; s <= 4; s++) {
        const sc = `0${s}`;
        const d = Math.floor(rnd() * 5) as Day;
        const h = 9 + Math.floor(rnd() * 8);
        sections.push(sec(code, sc, [[d, [h, h + 1]]]));
        for (let l = 1; l <= 2; l++)
          sections.push(
            sec(code, `${sc}/${sc}0${l}`, [[Math.floor(rnd() * 5) as Day, [9 + Math.floor(rnd() * 10)]]]),
          );
      }
      out.push(course(code, sections));
    }
    return out;
  }

  /** Kaba kuvvet referans: en iyi puan. */
  function bruteBest(courses: Course[], maxConflict: number): number {
    const opts = courses.map((c) => buildOptions(c));
    let best = Infinity;
    const rec = (i: number, mask: Uint16Array, conflicts: number) => {
      if (conflicts > maxConflict) return;
      if (i === opts.length) {
        best = Math.min(best, scoreSchedule(mask, DEFAULT_PREFS) + conflicts * 10);
        return;
      }
      for (const o of opts[i]!) rec(i + 1, orMask(mask, o.mask), conflicts + overlapCount(mask, o.mask));
    };
    rec(0, emptyMask(), 0);
    return best;
  }

  it('7 ders, 3 saat çakışma izni: en iyi puan kaba kuvvetle aynı', () => {
    const courses = randomCourses(7, 7);
    const r = solve({
      courses,
      cart: req(courses.map((c) => c.code)),
      prefs: { ...DEFAULT_PREFS, maxConflictHours: 3 },
      timeBudgetMs: 60_000,
    });
    expect(r.schedules[0]!.score).toBe(bruteBest(courses, 3));
  }, 60_000);

  it('10 ders, 4 saat çakışma izni: çakışmasız en iyi program da bulunur', () => {
    const courses = randomCourses(10, 42);
    const cart = req(courses.map((c) => c.code));
    const strict = solve({ courses, cart, prefs: DEFAULT_PREFS });
    const loose = solve({ courses, cart, prefs: { ...DEFAULT_PREFS, maxConflictHours: 4 } });
    if (strict.schedules.length)
      expect(loose.schedules[0]!.score).toBeLessThanOrEqual(strict.schedules[0]!.score);
  });

  it('9 ders (gerçekçi üst sınır), 4 saat çakışma izni: arama tamamlanır ve iş sınırı içinde kalır', () => {
    const courses = randomCourses(9, 42);
    const r = solve({
      courses,
      cart: req(courses.map((c) => c.code)),
      prefs: { ...DEFAULT_PREFS, maxConflictHours: 4 },
      timeBudgetMs: 60_000,
    });
    expect(r.complete).toBe(true);
    // Makine hızından bağımsız iş ölçüsü: bugün ~800 bin düğüm; 1,5 milyonu geçerse arama kötüleşmiş demektir.
    expect(r.nodes).toBeLessThan(1_500_000);
  }, 60_000);
});
