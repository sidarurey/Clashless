import { buildOptions } from '../solver/options.ts';
import { CMPE351 } from '../test-data/courses.ts';
import { gridLayout } from './png.ts';

describe('gridLayout', () => {
  const opt = buildOptions(CMPE351).find((o) => o.sectionIds[0] === 'CMPE 351.02')!;
  const L = gridLayout([opt], [CMPE351], []);

  it('Pzt–Cum sütunları ve 09:00–17:00 satırları', () => {
    expect(L.days).toEqual([0, 1, 2, 3, 4]);
    expect(L.hours[0]).toBe(9);
    expect(L.hours[L.hours.length - 1]).toBe(17);
  });

  it('bloğu doğru gün/saat hücresine ve birleşik yüksekliğe koyar', () => {
    const b = L.blocks.find((x) => x.label === 'CMPE 351.02')!;
    expect(b).toMatchObject({ col: 4, row: 0, rows: 3, sub: 'S-E1 305', conflict: false });
  });

  it('çakışan hücreyi işaretler', () => {
    const L2 = gridLayout([opt], [CMPE351], [{ day: 4, hour: 10, courses: ['A', 'B'] }]);
    expect(L2.blocks.find((x) => x.label === 'CMPE 351.02')!.conflict).toBe(true);
  });
});
