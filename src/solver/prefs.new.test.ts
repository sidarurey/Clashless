import { course, sec } from '../test-data/courses.ts';
import { sessionsToMask } from './masks.ts';
import { scoreSchedule } from './score.ts';
import { DEFAULT_PREFS, solve, type CartItem, type Preferences } from './solve.ts';

const item = (courseCode: string): CartItem => ({ courseCode, required: true, allowCrossLab: false });
const p = (x: Partial<Preferences>): Preferences => ({ ...DEFAULT_PREFS, ...x });
const ids = (s: { options: { sectionIds: string[] }[] }) => s.options.flatMap((o) => o.sectionIds).sort();

describe('yeni tercihler', () => {
  const A = course('A 101', [sec('A 101', '01', [[1, [13, 14]]]), sec('A 101', '02', [[3, [9, 10]]])]);
  const B = course('B 101', [sec('B 101', '01', [[1, [12]]]), sec('B 101', '02', [[2, [15]]])]);

  it('meşgul saatlere ders koymaz', () => {
    const r = solve({
      courses: [A],
      cart: [item('A 101')],
      prefs: p({ blocked: [{ day: 1, from: 13, to: 14 }] }),
    });
    expect(r.schedules.map(ids)).toEqual([['A 101.02']]);
  });

  it('öğle arası: aynı gün 12 ve 13 ikisi birden dolu olamaz', () => {
    const r = solve({
      courses: [A, B],
      cart: [item('A 101'), item('B 101')],
      prefs: p({ lunchBreak: true }),
    });
    for (const s of r.schedules) expect(ids(s)).not.toEqual(['A 101.01', 'B 101.01']);
    expect(r.schedules.length).toBe(3);
  });

  it('kampüse daha az gün: gün ağırlığı artar', () => {
    const twoDays = sessionsToMask([
      { day: 0, hours: [9], room: '', instructors: [] },
      { day: 2, hours: [9], room: '', instructors: [] },
    ]);
    expect(scoreSchedule(twoDays, p({ fewerDays: false }))).toBe(4);
    expect(scoreSchedule(twoDays, p({ fewerDays: true }))).toBe(16);
  });

  it('varsayılanlar', () => {
    expect(DEFAULT_PREFS).toMatchObject({ blocked: [], lunchBreak: false, fewerDays: false });
  });
});
