// Aramada saat özeti: "Pzt 9–11, Per 13" — teori section'ları, lab/PS hariç.
import { CMPE351, course, sec } from '../test-data/courses.ts';
import { courseTimeSummary } from './timeSummary.ts';

describe('courseTimeSummary', () => {
  it('her teori section için gün ve saat aralığı; lab/PS sayılmaz', () => {
    expect(courseTimeSummary(CMPE351)).toBe('Cum 14–16 · Cum 9–11');
  });

  it('bir section birden çok gün ve tek saat içerebilir', () => {
    const c = course('AA 101', [
      sec('AA 101', '01', [
        [0, [9, 10, 11]],
        [3, [13]],
      ]),
    ]);
    expect(courseTimeSummary(c)).toBe('Pzt 9–11, Per 13');
  });

  it('aynı saatteki section tekrar yazılmaz; ardışık olmayan saatler ayrı aralık', () => {
    const c = course('AA 101', [
      sec('AA 101', '01', [[1, [9, 10, 13]]]),
      sec('AA 101', '02', [[1, [9, 10, 13]]]),
    ]);
    expect(courseTimeSummary(c)).toBe('Sal 9–10, Sal 13');
  });

  it('çok section varsa ilk üçü ve kalan sayısı', () => {
    const c = course(
      'AA 101',
      [0, 1, 2, 3, 4].map((d) => sec('AA 101', `0${d + 1}`, [[d as 0 | 1 | 2 | 3 | 4, [9]]])),
    );
    expect(courseTimeSummary(c)).toBe('Pzt 9 · Sal 9 · Çar 9 · +2 section');
  });

  it('online section ve saatsiz ders', () => {
    expect(courseTimeSummary(course('AA 101', [sec('AA 101', '01', [])]))).toBe('online');
    expect(courseTimeSummary(course('AA 101', []))).toBe('');
  });
});
