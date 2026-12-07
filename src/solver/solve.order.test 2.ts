// G-025: eşit puanlı programlar girdi sırasından bağımsız, section kimliğine göre sabit sırada.
import type { Course } from '../data/schema.ts';
import { course, sec } from '../test-data/courses.ts';
import { DEFAULT_PREFS, solve } from './solve.ts';

const A = course('AA 101', [
  sec('AA 101', '01', [[0, [9]]]),
  sec('AA 101', '02', [[1, [9]]]),
  sec('AA 101', '03', [[2, [9]]]),
]);
const B = course('BB 101', [
  sec('BB 101', '01', [[0, [10]]]),
  sec('BB 101', '02', [[1, [10]]]),
  sec('BB 101', '03', [[2, [10]]]),
]);

const run = (courses: Course[], codes: string[]) =>
  solve({
    courses,
    cart: codes.map((courseCode) => ({ courseCode, required: true, allowCrossLab: false })),
    prefs: { ...DEFAULT_PREFS, minimizeGaps: false },
  }).schedules.map((s) => [
    s.score,
    s.options
      .flatMap((o) => o.sectionIds)
      .sort()
      .join('+'),
  ]);

describe('deterministik sıra (G-025)', () => {
  it('girdi sırası karışık iki çalıştırmada aynı sıra', () => {
    const rev = (c: Course): Course => ({ ...c, sections: [...c.sections].reverse() });
    const first = run([A, B], ['AA 101', 'BB 101']);
    const second = run([rev(B), rev(A)], ['BB 101', 'AA 101']);
    expect(second).toEqual(first);
    // Eşit puanlılar kimliğe göre artan
    for (let i = 1; i < first.length; i++)
      if (first[i]![0] === first[i - 1]![0])
        expect(String(first[i]![1]) > String(first[i - 1]![1])).toBe(true);
  });
});
