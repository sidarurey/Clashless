import { sessionsToMask, orMask, overlapSlots, overlapCount, emptyMask } from './masks.ts';

const m = (day: 0 | 1 | 2 | 3 | 4 | 5 | 6, hours: number[]) =>
  sessionsToMask([{ day, hours, room: '', instructors: [] }]);

describe('masks', () => {
  it('çakışan saatleri gün/saat olarak verir', () => {
    expect(overlapSlots(m(4, [9, 10, 11]), m(4, [11, 12]))).toEqual([{ day: 4, hour: 11 }]);
    expect(overlapCount(m(4, [9, 10, 11]), m(4, [11, 12]))).toBe(1);
  });

  it('farklı günler çakışmaz', () => {
    expect(overlapSlots(m(0, [9]), m(1, [9]))).toEqual([]);
  });

  it('22:00 ve 09:00 blokları temsil edilir', () => {
    expect(overlapSlots(m(6, [9, 22]), m(6, [22]))).toEqual([{ day: 6, hour: 22 }]);
  });

  it('orMask birleştirir, girdileri değiştirmez', () => {
    const a = m(0, [9]);
    const b = m(0, [10]);
    const c = orMask(a, b);
    expect(overlapCount(c, m(0, [9, 10]))).toBe(2);
    expect(overlapCount(a, m(0, [10]))).toBe(0);
  });

  it('boş oturum listesi boş maske verir', () => {
    expect(Array.from(sessionsToMask([]))).toEqual(Array.from(emptyMask()));
    expect(Array.from(emptyMask()).every((x) => x === 0)).toBe(true);
  });
});
