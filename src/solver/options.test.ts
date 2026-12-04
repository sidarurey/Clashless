import { CMPE351, course, sec } from '../test-data/courses.ts';
import { emptyMask } from './masks.ts';
import { buildOptions } from './options.ts';

const ids = (o: { sectionIds: string[] }) => o.sectionIds.join('+');

describe('buildOptions', () => {
  it('her teori şubesini kendi lablarıyla eşler', () => {
    const opts = buildOptions(CMPE351);
    expect(opts.map(ids).sort()).toEqual([
      'CMPE 351.01+CMPE 351.01/0101',
      'CMPE 351.01+CMPE 351.01/0102',
      'CMPE 351.02+CMPE 351.02/0201',
    ]);
    expect(opts.every((o) => !o.crossLab && o.courseCode === 'CMPE 351')).toBe(true);
  });

  it('allowCrossLab ile tüm lablar denenir ve çaprazlar işaretlenir', () => {
    const opts = buildOptions(CMPE351, { allowCrossLab: true });
    expect(opts).toHaveLength(6);
    const cross = opts.find((o) => ids(o) === 'CMPE 351.02+CMPE 351.01/0101');
    expect(cross?.crossLab).toBe(true);
  });

  it('labsız teori şubesi tek başına seçenektir', () => {
    const c = course('X 101', [
      sec('X 101', '01', [[0, [9]]]),
      sec('X 101', '01/0101', [[0, [10]]]),
      sec('X 101', '03', [[1, [9]]]),
    ]);
    expect(buildOptions(c).map(ids).sort()).toEqual(['X 101.01+X 101.01/0101', 'X 101.03']);
    expect(buildOptions(c, { allowCrossLab: true }).map(ids)).toContain('X 101.03');
  });

  it('online şubenin maskesi boştur', () => {
    const c = course('X 102', [sec('X 102', '01', [])]);
    const [o] = buildOptions(c);
    expect(Array.from(o!.mask)).toEqual(Array.from(emptyMask()));
  });

  it('teori şubesi olmayan ders seçenek üretmez', () => {
    expect(buildOptions(course('X 103', []))).toEqual([]);
  });
});
