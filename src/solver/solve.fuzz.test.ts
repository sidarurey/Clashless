// G-045: tohumlu 300 rastgele örnekte çözücünün en iyi puanı kaba kuvvetle aynı.
import type { Course, Day } from '../data/schema.ts';
import { course, sec } from '../test-data/courses.ts';
import { emptyMask, orMask, overlapCount } from './masks.ts';
import { buildOptions } from './options.ts';
import { scoreSchedule } from './score.ts';
import { DEFAULT_PREFS, solve, type Preferences } from './solve.ts';

const CONFLICT_PENALTY = 10;

function rng(seed0: number) {
  let seed = seed0 >>> 0 || 1;
  return () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
}

function instance(seed: number): { courses: Course[]; prefs: Preferences } {
  const rnd = rng(seed);
  const n = 2 + Math.floor(rnd() * 4); // 2–5 ders
  const courses: Course[] = [];
  for (let i = 0; i < n; i++) {
    const code = `F ${100 + i}`;
    const sections = [];
    const k = 1 + Math.floor(rnd() * 3); // 1–3 teori section'ı
    for (let s = 1; s <= k; s++) {
      const sc = `0${s}`;
      const d = Math.floor(rnd() * 5) as Day;
      const h = 9 + Math.floor(rnd() * 8);
      const len = 1 + Math.floor(rnd() * 3);
      sections.push(sec(code, sc, [[d, Array.from({ length: len }, (_, j) => h + j)]]));
      if (rnd() < 0.3)
        sections.push(
          sec(code, `${sc}/${sc}01`, [[Math.floor(rnd() * 5) as Day, [9 + Math.floor(rnd() * 10)]]]),
        );
    }
    courses.push(course(code, sections));
  }
  const prefs: Preferences = {
    ...DEFAULT_PREFS,
    maxConflictHours: Math.floor(rnd() * 3),
    minimizeGaps: rnd() < 0.7,
    fewerDays: rnd() < 0.3,
  };
  return { courses, prefs };
}

function bruteBest(courses: Course[], prefs: Preferences): number {
  const opts = courses.map((c) => buildOptions(c));
  let best = Infinity;
  const rec = (i: number, mask: Uint16Array, conflicts: number) => {
    if (conflicts > prefs.maxConflictHours) return;
    if (i === opts.length) {
      best = Math.min(best, scoreSchedule(mask, prefs) + conflicts * CONFLICT_PENALTY);
      return;
    }
    for (const o of opts[i]!) rec(i + 1, orMask(mask, o.mask), conflicts + overlapCount(mask, o.mask));
  };
  rec(0, emptyMask(), 0);
  return best;
}

describe('çözücü fuzz (G-045)', () => {
  it('300 tohumlu örnekte en iyi puan kaba kuvvetle aynı, 10 sn altında', () => {
    const started = performance.now();
    for (let seed = 1; seed <= 300; seed++) {
      const { courses, prefs } = instance(seed);
      const r = solve({
        courses,
        cart: courses.map((c) => ({ courseCode: c.code, required: true, allowCrossLab: false })),
        prefs,
        timeBudgetMs: 5_000,
      });
      const best = bruteBest(courses, prefs);
      if (best === Infinity) expect(r.schedules.length, `tohum ${seed}`).toBe(0);
      else expect(r.schedules[0]?.score, `tohum ${seed}`).toBe(best);
    }
    expect(performance.now() - started).toBeLessThan(10_000);
  }, 20_000);
});
