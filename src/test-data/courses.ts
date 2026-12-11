import type { Course, Day, Section } from '../data/schema.ts';

/** Kısa yazım: sec('CMPE 351', '02', [[4, [9,10,11]]]) */
export function sec(course: string, code: string, slots: [Day, number[]][], room = 'R'): Section {
  const slash = code.indexOf('/');
  return {
    id: `${course}.${code}`,
    code,
    parent: slash === -1 ? null : code.slice(0, slash),
    online: slots.length === 0,
    sessions: slots.map(([day, hours]) => ({ day, hours, room, instructors: [] })),
  };
}

export function course(code: string, sections: Section[]): Course {
  return { code, name: code, sourceUrl: 'https://x', sections };
}

/** ECTS'ten okunan gerçek CMPE 351 (2026 Güz). */
export const CMPE351 = course('CMPE 351', [
  sec('CMPE 351', '01', [[4, [14, 15, 16]]], 'S-ÇSM 201'),
  sec('CMPE 351', '01/0101', [[3, [12, 13]]], 'S-E2 106'),
  sec('CMPE 351', '01/0102', [[0, [16, 17]]], 'S-E3 305'),
  sec('CMPE 351', '02', [[4, [9, 10, 11]]], 'S-E1 305'),
  sec('CMPE 351', '02/0201', [[2, [11, 12]]], 'S-E3 306'),
]);

/** Proje sahibinin 2026 Güz SIS programı, her ders tek şubeli. */
export const FALL_2026 = [
  course('EEEN 103', [
    sec('EEEN 103', '01', [[1, [9, 10, 11]]]),
    sec('EEEN 103', '01/0101', [[1, [16, 17]]]),
  ]),
  course('CMPE 331', [
    sec('CMPE 331', '01', [[1, [10, 11, 12]]]),
    sec('CMPE 331', '01/0101', [[2, [14, 15]]]),
  ]),
  course('CMPE 321', [sec('CMPE 321', '01', [[1, [14, 15, 16]]]), sec('CMPE 321', '01/0102', [[4, [15]]])]),
  course('CMPE 411', [sec('CMPE 411', '01', [[2, [9, 10, 11]]]), sec('CMPE 411', '01/0101', [[4, [16]]])]),
  course('CMPE 351', [
    sec('CMPE 351', '02', [[4, [9, 10, 11]]]),
    sec('CMPE 351', '02/0201', [[2, [11, 12]]]),
  ]),
  course('BUS 211', [sec('BUS 211', '02', [[3, [14, 15, 16]]]), sec('BUS 211', '02/0201', [[4, [16]]])]),
  course('CMPE 301', [
    sec('CMPE 301', '01', [
      [0, [11, 12]],
      [3, [9]],
    ]),
  ]),
];

/** Tek saatlik şubeler: mkOneHour('AA 101', [['01', 0, 9]]) → Pzt 9'da 01 şubesi. */
export function mkOneHour(code: string, secs: [string, Day, number][]): Course {
  return {
    code,
    name: code,
    sourceUrl: '',
    sections: secs.map(([s, day, h]) => ({
      id: `${code}.${s}`,
      code: s,
      parent: null,
      online: false,
      sessions: [{ day, hours: [h], room: 'R', instructors: [] }],
    })),
  };
}
