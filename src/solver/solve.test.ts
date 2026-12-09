import type { Course, Day } from '../data/schema.ts';
import { course, FALL_2026, sec } from '../test-data/courses.ts';
import { DEFAULT_PREFS, solve, type CartItem, type Preferences } from './solve.ts';

const cartOf = (codes: string[], required = true): CartItem[] =>
  codes.map((courseCode) => ({ courseCode, required, allowCrossLab: false }));
const prefs = (p: Partial<Preferences> = {}): Preferences => ({ ...DEFAULT_PREFS, ...p });
const ids = (s: { options: { sectionIds: string[] }[] }) => s.options.flatMap((o) => o.sectionIds).sort();

describe('solve — proje sahibinin 2026 Güz programı', () => {
  const codes = FALL_2026.map((c) => c.code);

  it('çakışmaya izin yokken program bulamaz', () => {
    const r = solve({ courses: FALL_2026, cart: cartOf(codes), prefs: prefs() });
    expect(r.schedules).toEqual([]);
  });

  it('5 saat çakışmaya izin verince tek programı ve tam çakışma listesini verir', () => {
    const r = solve({ courses: FALL_2026, cart: cartOf(codes), prefs: prefs({ maxConflictHours: 5 }) });
    expect(r.schedules).toHaveLength(1);
    expect(r.schedules[0]!.conflictSlots).toEqual([
      { day: 1, hour: 10, courses: ['CMPE 331', 'EEEN 103'] },
      { day: 1, hour: 11, courses: ['CMPE 331', 'EEEN 103'] },
      { day: 1, hour: 16, courses: ['CMPE 321', 'EEEN 103'] },
      { day: 2, hour: 11, courses: ['CMPE 351', 'CMPE 411'] },
      { day: 4, hour: 16, courses: ['BUS 211', 'CMPE 411'] },
    ]);
  });

  it('4 saat çakışma yetmez', () => {
    const r = solve({ courses: FALL_2026, cart: cartOf(codes), prefs: prefs({ maxConflictHours: 4 }) });
    expect(r.schedules).toEqual([]);
  });
});

describe('solve — tercihler', () => {
  const A = course('A 101', [sec('A 101', '01', [[4, [9]]]), sec('A 101', '02', [[0, [13]]])]);
  const B = course('B 101', [sec('B 101', '01', [[0, [9]]]), sec('B 101', '02', [[2, [11]]])]);

  it('boş gün istenince o güne ders koymaz', () => {
    const r = solve({ courses: [A, B], cart: cartOf(['A 101', 'B 101']), prefs: prefs({ freeDays: [4] }) });
    expect(r.schedules.length).toBeGreaterThan(0);
    for (const s of r.schedules) expect(ids(s)).not.toContain('A 101.01');
  });

  it('en erken saatten önce ders koymaz', () => {
    const r = solve({
      courses: [A, B],
      cart: cartOf(['A 101', 'B 101']),
      prefs: prefs({ earliestHour: 10 }),
    });
    expect(r.schedules.map(ids)).toEqual([['A 101.02', 'B 101.02']]);
  });

  it('en geç saatten sonra ders koymaz (18:00 sınırı 18:00 bloğunu da dışlar)', () => {
    const L = course('L 101', [sec('L 101', '01', [[0, [17, 18]]]), sec('L 101', '02', [[1, [16, 17]]])]);
    const r = solve({ courses: [L], cart: cartOf(['L 101']), prefs: prefs({ latestHour: 18 }) });
    expect(r.schedules.map(ids)).toEqual([['L 101.02']]);
  });

  it('sabitlenen şube dışını kullanmaz, hariç tutulanı hiç kullanmaz', () => {
    const cart: CartItem[] = [
      { courseCode: 'A 101', required: true, allowCrossLab: false, pinnedSectionIds: ['A 101.02'] },
      { courseCode: 'B 101', required: true, allowCrossLab: false, excludedSectionIds: ['B 101.02'] },
    ];
    const r = solve({ courses: [A, B], cart, prefs: prefs() });
    expect(r.schedules.map(ids)).toEqual([['A 101.02', 'B 101.01']]);
  });

  it('sonuçları puana göre (küçük = iyi) sıralar', () => {
    const r = solve({ courses: [A, B], cart: cartOf(['A 101', 'B 101']), prefs: prefs() });
    const scores = r.schedules.map((s) => s.score);
    expect([...scores].sort((a, b) => a - b)).toEqual(scores);
  });
});

describe('solve — zorunlu / isteğe bağlı', () => {
  const X = course('X 101', [sec('X 101', '01', [[1, [10]]])]);
  const Y = course('Y 101', [sec('Y 101', '01', [[1, [10]]])]);
  const Z = course('Z 101', [sec('Z 101', '01', [[3, [10]]])]);

  it('imkânsızlığa yol açan isteğe bağlı dersi bırakır', () => {
    const cart: CartItem[] = [
      { courseCode: 'X 101', required: true, allowCrossLab: false },
      { courseCode: 'Y 101', required: false, allowCrossLab: false },
      { courseCode: 'Z 101', required: false, allowCrossLab: false },
    ];
    const r = solve({ courses: [X, Y, Z], cart, prefs: prefs() });
    expect(r.schedules).toHaveLength(1);
    expect(r.schedules[0]!.droppedCourses).toEqual(['Y 101']);
    expect(ids(r.schedules[0]!)).toEqual(['X 101.01', 'Z 101.01']);
  });

  it('zorunlu dersi asla bırakmaz', () => {
    const r = solve({ courses: [X, Y], cart: cartOf(['X 101', 'Y 101']), prefs: prefs() });
    expect(r.schedules).toEqual([]);
  });

  it('tam sepet mümkünse hiçbir ders bırakılmaz', () => {
    const r = solve({ courses: [X, Z], cart: cartOf(['X 101', 'Z 101'], false), prefs: prefs() });
    expect(r.schedules[0]!.droppedCourses).toEqual([]);
  });

  it('boş sepette boş sonuç döner', () => {
    expect(solve({ courses: [X], cart: [], prefs: prefs() }).schedules).toEqual([]);
  });

  it('veride olmayan dersi yok sayar', () => {
    const r = solve({ courses: [X], cart: cartOf(['X 101', 'YOK 999']), prefs: prefs() });
    expect(r.schedules.map(ids)).toEqual([['X 101.01']]);
  });
});

describe('solve — performans', () => {
  it('8 ders × 4 section × 2 lab: iş sınırı içinde, en fazla 200 sonuç', () => {
    let seed = 42;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    const courses: Course[] = [];
    for (let i = 0; i < 8; i++) {
      const code = `R ${100 + i}`;
      const sections = [];
      for (let s = 1; s <= 4; s++) {
        const sc = `0${s}`;
        const d = Math.floor(rnd() * 5) as Day;
        const h = 9 + Math.floor(rnd() * 8);
        sections.push(sec(code, sc, [[d, [h, h + 1]]]));
        for (let l = 1; l <= 2; l++) {
          const ld = Math.floor(rnd() * 5) as Day;
          sections.push(sec(code, `${sc}/${sc}0${l}`, [[ld, [9 + Math.floor(rnd() * 10)]]]));
        }
      }
      courses.push(course(code, sections));
    }
    const r = solve({
      courses,
      cart: cartOf(courses.map((c) => c.code)),
      prefs: prefs({ maxConflictHours: 2 }),
      timeBudgetMs: 60_000,
    });
    expect(r.complete).toBe(true);
    expect(r.nodes).toBeLessThan(1_000_000); // makine hızından bağımsız iş sınırı
    expect(r.schedules.length).toBeLessThanOrEqual(200);
    expect(r.schedules.length).toBeGreaterThan(0);
  }, 60_000);
});

describe('isteğe bağlı ders önceliği (G-033)', () => {
  it('sığmazsa önce sepette alttaki (düşük öncelikli) ders bırakılır', () => {
    const a = course('A 101', [sec('A 101', '01', [[0, [9]]])]);
    const b = course('B 101', [sec('B 101', '01', [[0, [9]]])]);
    const run = (order: string[]) =>
      solve({
        courses: [a, b],
        cart: order.map((c) => ({ courseCode: c, required: false, allowCrossLab: false })),
        prefs: DEFAULT_PREFS,
      }).schedules[0]!.droppedCourses;
    expect(run(['A 101', 'B 101'])).toEqual(['B 101']);
    expect(run(['B 101', 'A 101'])).toEqual(['A 101']);
  });
});
