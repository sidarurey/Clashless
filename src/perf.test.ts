// Gerçek Bahar verisi büyüklüğünde (≈1500 ders) hız: arama ve çözücü kayıt günü telefonda da hızlı olmalı.
import { describe, expect, it } from 'vitest';
import type { Course, Day } from './data/schema.ts';
import { DEFAULT_PREFS, solve } from './solver/solve.ts';
import { searchKey } from './ui/format.ts';

/** Deterministik sahte veri (Math.random değil): aynı test her çalıştırmada aynı. */
function bigTerm(n: number): Course[] {
  let seed = 42;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  const prefixes = ['CMPE', 'MATH', 'ECON', 'LAW', 'PSY', 'BUS', 'ARCH', 'COMM', 'IR', 'FILM', 'HIST', 'ENG'];
  return Array.from({ length: n }, (_, i) => {
    const code = `${prefixes[i % prefixes.length]} ${100 + i}`;
    const sections = Array.from({ length: 1 + Math.floor(rnd() * 3) }, (_, s) => {
      const day = Math.floor(rnd() * 5) as Day;
      const start = 9 + Math.floor(rnd() * 9);
      return {
        id: `${code}.0${s + 1}`,
        code: `0${s + 1}`,
        parent: null,
        online: false,
        sessions: [
          {
            day,
            hours: [start, start + 1, start + 2].filter((h) => h <= 22),
            room: 'S-E1 101',
            instructors: [`Hoca ${i % 97}`],
          },
        ],
      };
    });
    return { code, name: `Ders ${i} adı`, sourceUrl: '', sections };
  });
}

describe('büyük veri hızı', () => {
  const courses = bigTerm(1500);

  it('arama dizini ve bir arama 1500 derste hızlı', () => {
    const t0 = performance.now();
    const index = courses.map((c) => ({ c, key: searchKey(`${c.code} ${c.name}`) }));
    const t1 = performance.now();
    const hits = index.filter((x) => x.key.includes(searchKey('cmpe1')));
    const t2 = performance.now();
    expect(hits.length).toBeGreaterThan(0);
    expect(t1 - t0).toBeLessThan(300); // makinede ~5 ms; CI yavaşlığına geniş pay
    expect(t2 - t1).toBeLessThan(50);
  });

  it('7 derslik sepet süre bütçesinde biter', () => {
    const cart = courses
      .filter((c) => c.sections.length >= 2)
      .slice(0, 7)
      .map((c) => ({ courseCode: c.code, required: false, allowCrossLab: false }));
    const t0 = performance.now();
    const r = solve({ courses, cart, prefs: DEFAULT_PREFS });
    const ms = performance.now() - t0;
    expect(r.timedOut).not.toBe(true);
    expect(ms).toBeLessThan(2500);
  }, 20_000);
});
