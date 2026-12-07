import { describe, expect, it } from 'vitest';
import type { Course } from '../data/schema.ts';
import { retakeFirst } from './retakeFirst.ts';

const mk = (code: string, slots: [number, number][]): Course => ({
  code,
  name: code,
  sourceUrl: '',
  sections: slots.map(([day, h], i) => ({
    id: `${code}.0${i + 1}`,
    code: `0${i + 1}`,
    parent: null,
    online: false,
    sessions: [{ day: day as 0, hours: [h], room: 'R', instructors: [] }],
  })),
});

describe('retakeFirst (G-065)', () => {
  const R = mk('MATH 102', [
    [0, 9],
    [1, 9],
  ]);
  const X = mk('CMPE 201', [
    [0, 9],
    [2, 9],
  ]);
  const Y = mk('CMPE 202', [
    [1, 9],
    [3, 9],
  ]);
  const Z = mk('CMPE 203', [[4, 9]]);

  it('alttan dersin her section’ı başka derslerle çakışıyorsa önce alınmalı der', () => {
    expect(retakeFirst([R, X, Y], ['MATH 102', 'CMPE 201', 'CMPE 202'], new Set(['MATH 102']))).toEqual([
      { code: 'MATH 102', with: ['CMPE 201', 'CMPE 202'] },
    ]);
  });

  it('çakışmasız bir section varsa uyarı yok', () => {
    expect(retakeFirst([R, X, Z], ['MATH 102', 'CMPE 201', 'CMPE 203'], new Set(['MATH 102']))).toEqual([]);
  });

  it('alttan olmayan derse uyarı yok', () => {
    expect(retakeFirst([R, X, Y], ['MATH 102', 'CMPE 201', 'CMPE 202'], new Set())).toEqual([]);
  });
});
