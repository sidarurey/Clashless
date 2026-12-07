// G-172: çözücü kıyası. Sabit tohumlu örneklerde süre ve düğüm sayısı; sonuç bench-results.json'a yazılır.
// Kullanım: npm run bench
import { writeFileSync } from 'node:fs';
import type { Course, Day } from '../src/data/schema.ts';
import { DEFAULT_PREFS, solve } from '../src/solver/solve.ts';
import { course, sec } from '../src/test-data/courses.ts';

function instance(seed: number, nCourses: number, nSections: number, nLabs: number): Course[] {
  let x = seed;
  const rnd = () => (x = (x * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  const out: Course[] = [];
  for (let i = 0; i < nCourses; i++) {
    const code = `B ${100 + i}`;
    const sections = [];
    for (let s = 1; s <= nSections; s++) {
      const sc = `0${s}`;
      const d = Math.floor(rnd() * 5) as Day;
      const h = 9 + Math.floor(rnd() * 8);
      sections.push(sec(code, sc, [[d, [h, h + 1]]]));
      for (let l = 1; l <= nLabs; l++)
        sections.push(
          sec(code, `${sc}/${sc}0${l}`, [[Math.floor(rnd() * 5) as Day, [9 + Math.floor(rnd() * 10)]]]),
        );
    }
    out.push(course(code, sections));
  }
  return out;
}

const CASES = [
  { name: '5 ders × 3 section', seed: 1, n: 5, s: 3, l: 1 },
  { name: '8 ders × 4 section × 2 lab', seed: 42, n: 8, s: 4, l: 2 },
  { name: '10 ders × 5 section × 2 lab', seed: 7, n: 10, s: 5, l: 2 },
];

const results = CASES.map((c) => {
  const courses = instance(c.seed, c.n, c.s, c.l);
  const cart = courses.map((x) => ({ courseCode: x.code, required: true, allowCrossLab: false }));
  const r = solve({ courses, cart, prefs: { ...DEFAULT_PREFS, maxConflictHours: 2 }, timeBudgetMs: 5000 });
  return {
    name: c.name,
    ms: Math.round(r.elapsedMs),
    nodes: r.nodes ?? null,
    schedules: r.schedules.length,
    complete: r.complete ?? false,
  };
});
console.table(results);
writeFileSync(
  'bench-results.json',
  JSON.stringify({ date: new Date().toISOString(), results }, null, 2) + '\n',
);
console.log('✓ bench-results.json');
