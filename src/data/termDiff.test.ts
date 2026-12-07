import { describe, expect, it } from 'vitest';
import { course, sec } from '../test-data/courses.ts';
import { changedCourses, courseFingerprints, diffTerms } from './termDiff.ts';

const A1 = course('AA 101', [sec('AA 101', '01', [[0, [9]]]), sec('AA 101', '02', [[1, [9]]])]);
const A2 = course('AA 101', [sec('AA 101', '01', [[0, [10]]]), sec('AA 101', '03', [[2, [9]]])]);
const B = course('BB 101', [sec('BB 101', '01', [[3, [9]]])]);

describe('dönem farkı (K-053)', () => {
  it('eklenen, silinen ve saati değişen section’ları bulur', () => {
    expect(diffTerms({ courses: [A1, B] }, { courses: [A2, B] })).toEqual({
      added: ['AA 101.03'],
      removed: ['AA 101.02'],
      changed: ['AA 101.01'],
    });
  });

  it('aynı veride fark yok', () => {
    expect(diffTerms({ courses: [A1, B] }, { courses: [A1, B] })).toEqual({
      added: [],
      removed: [],
      changed: [],
    });
  });

  it('kayıtlı derslerden saati değişenleri söyler; yeni eklenen ders sayılmaz', () => {
    const before = courseFingerprints([A1, B], ['AA 101']);
    const now = courseFingerprints([A2, B], ['AA 101', 'BB 101']);
    expect(changedCourses(before, now)).toEqual(['AA 101']);
    expect(changedCourses(now, now)).toEqual([]);
  });
});
