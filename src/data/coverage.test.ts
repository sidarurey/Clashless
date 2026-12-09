import { course, sec } from '../test-data/courses.ts';
import { departmentCoverage } from './coverage.ts';

describe('bölüm kapsamı (K-054)', () => {
  it('bölüm başına ders sayısı', () => {
    const c = (code: string) => course(code, [sec(code, '01', [[0, [9]]])]);
    expect(departmentCoverage([c('CMPE 101'), c('MATH 101'), c('CMPE 102')])).toEqual([
      { dept: 'CMPE', count: 2 },
      { dept: 'MATH', count: 1 },
    ]);
  });
});
