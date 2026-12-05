import { describe, expect, it } from 'vitest';
import type { Program } from '../data/schema.ts';
import { programStatus } from './program.ts';
import { buildSuggestions } from './suggestions.ts';
import { course, sec } from '../test-data/courses.ts';

const prog: Program = {
  id: 'cmpe',
  name: 'Bilgisayar Mühendisliği',
  semesters: [
    { year: 1, semester: 'GÜZ', items: [{ item: 'MATH 101', credits: 7 }] },
    {
      year: 2,
      semester: 'BAHAR',
      items: [
        { item: 'CMPE 212', credits: 6 },
        { item: 'CMPE Fakülte Listesi', credits: 6 },
      ],
    },
  ],
};
const term = {
  id: 'demo',
  label: 'x',
  updatedAt: 'x',
  courses: ['MATH 101', 'CMPE 212', 'CMPE 341'].map((c) => course(c, [sec(c, '01', [[0, [9]]])])),
  electiveLists: [{ name: 'CMPE Fakülte Listesi', codes: ['CMPE 341'] }],
};

describe('programStatus (bölümünü seç)', () => {
  it('yalnız seçilen dönemin dersleri ve seçmeli boşlukları önerilir', () => {
    const s = buildSuggestions(programStatus(prog, 2, 'BAHAR'), term);
    expect(s.curriculum).toEqual(['CMPE 212']);
    expect(s.autoRequired).toEqual([]);
    expect(s.electiveSlots).toEqual([
      { slot: 'CMPE Fakülte Listesi', credits: 6, known: true, options: ['CMPE 341'] },
    ]);
  });
  it('notu bilinmediği için hiçbir ders gizlenmez/geçilmiş sayılmaz', () => {
    const st = programStatus(prog, 2, 'BAHAR');
    expect(st.states.size).toBe(0);
  });
});
