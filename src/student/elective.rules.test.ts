// Seçmeli kuralları (proje sahibinden, 5 Aralık 2026):
// - Her seçmeli boşluğu tek ders; aynı liste iki dönemde varsa her boşluk ayrı bir hak.
// - Seçmeliden kalan öğrenci aynı dersi almak zorunda değil: boşluk yeniden açılır, kalınan ders zorunlu eklenmez.
// - Not yükseltmek için de aynı seçmeli şart değil: geçilen (C-/D+/D) seçmelinin boşluğu isteğe bağlı açılır.
import { describe, expect, it } from 'vitest';
import type { Term } from '../data/schema.ts';
import { course, sec } from '../test-data/courses.ts';
import { parseCurriculum } from './parseCurriculum.ts';
import { buildStatus } from './status.ts';
import { assignSlots, buildSuggestions, requiredRetakes } from './suggestions.ts';

const c = (code: string) => course(code, [sec(code, '01', [[0, [9]]])]);
const term: Term = {
  id: '2026-2',
  label: 'Bahar',
  updatedAt: 'x',
  courses: ['MATH 102', 'CMPE 341', 'CMPE 352', 'CMPE 361', 'SPAN 101'].map(c),
  electiveLists: [{ name: 'CMPE Fakülte Listesi', codes: ['CMPE 341', 'CMPE 352', 'CMPE 361'] }],
};
const text = [
  '1. YIL / BAHAR',
  'MATH 102\t7\t2026/Bahar\tMATH 102\tF\t\t',
  '2. YIL / GÜZ',
  'CMPE Fakülte Listesi\t6\t2026/Güz\tCMPE 352\tF\t\t',
  'Tüm Seçmeli Dersler Listesi\t5\t2026/Güz\tSPAN 101\tD\t\t',
  '2. YIL / BAHAR',
  'CMPE Fakülte Listesi\t6\t\t\t\t\t',
].join('\n');
const status = buildStatus(parseCurriculum(text));
const s = buildSuggestions(status, term);

describe('seçmeli kuralları', () => {
  it('kalınan zorunlu ders alttan zorunlu; kalınan seçmeli zorunlu değil', () => {
    expect(s.autoRequired).toEqual(['MATH 102']);
    expect(requiredRetakes(status)).toEqual(new Set(['MATH 102']));
  });

  it('kalınan seçmelinin boşluğu yeniden açılır; aynı ders de diğerleri de seçilebilir', () => {
    const reopened = s.electiveSlots.filter((e) => e.slot === 'CMPE Fakülte Listesi' && e.failedCode);
    expect(reopened).toHaveLength(1);
    expect(reopened[0]!.failedCode).toBe('CMPE 352');
    expect(reopened[0]!.options).toEqual(['CMPE 341', 'CMPE 352', 'CMPE 361']);
  });

  it('aynı liste iki dönemde: iki ayrı boşluk (iki hak)', () => {
    expect(s.electiveSlots.filter((e) => e.slot === 'CMPE Fakülte Listesi')).toHaveLength(2);
  });

  it('düşük notla geçilen seçmeli: not yükseltmek için isteğe bağlı boşluk', () => {
    expect(s.improvable).toEqual([
      expect.objectContaining({ slot: 'Tüm Seçmeli Dersler Listesi', passedCode: 'SPAN 101', grade: 'D' }),
    ]);
  });
});

describe('assignSlots: her boşluğa tek ders', () => {
  it('sepetteki dersler boşluklara birer birer yerleşir; fazlası boşluk doldurmaz', () => {
    const slots = s.electiveSlots;
    const a = assignSlots(slots, ['CMPE 341', 'CMPE 361', 'CMPE 352']);
    const fac = slots.map((x, i) => [x.slot, a[i]]).filter(([n]) => n === 'CMPE Fakülte Listesi');
    expect(fac.map(([, v]) => v)).toEqual(['CMPE 341', 'CMPE 361']);
  });
});
