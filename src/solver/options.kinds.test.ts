import { course, sec } from '../test-data/courses.ts';
import { buildOptions } from './options.ts';

const ids = (o: { sectionIds: string[] }) => o.sectionIds.join('+');

// G-046: hem lab hem PS isteyen derste her türden tam bir alt section seçilir.
describe('buildOptions — lab + PS gruplama', () => {
  const c = course('Y 201', [
    sec('Y 201', '01', [[0, [9]]]),
    { ...sec('Y 201', '01/L1', [[1, [9]]]), kind: 'lab' },
    { ...sec('Y 201', '01/L2', [[1, [11]]]), kind: 'lab' },
    { ...sec('Y 201', '01/P1', [[2, [9]]]), kind: 'ps' },
    { ...sec('Y 201', '01/P2', [[0, [9]]]), kind: 'ps' }, // teoriyle çakışır
  ]);

  it('her seçenekte bir lab ve bir PS olur; teoriyle çakışan PS elenir', () => {
    expect(buildOptions(c).map(ids).sort()).toEqual([
      'Y 201.01+Y 201.01/L1+Y 201.01/P1',
      'Y 201.01+Y 201.01/L2+Y 201.01/P1',
    ]);
  });

  it('iki lab ya da iki PS aynı seçenekte olmaz', () => {
    for (const o of buildOptions(c)) {
      expect(o.sectionIds.filter((s) => s.includes('/L'))).toHaveLength(1);
      expect(o.sectionIds.filter((s) => s.includes('/P'))).toHaveLength(1);
    }
  });

  it('PS seçeneği kalmazsa ders seçeneksiz kalır', () => {
    const d = course('Y 202', [
      sec('Y 202', '01', [[0, [9]]]),
      { ...sec('Y 202', '01/L1', [[1, [9]]]), kind: 'lab' },
      { ...sec('Y 202', '01/P1', [[0, [9]]]), kind: 'ps' },
    ]);
    expect(buildOptions(d)).toEqual([]);
  });
});
