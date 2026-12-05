import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildDemoTerm } from '../../tools/demo/build-demo.ts';
import { parseTerm } from '../data/schema.ts';
import { solve } from '../solver/solve.ts';
import { DEFAULT_PREFS } from '../solver/solve.ts';
import { parseCurriculum } from '../student/parseCurriculum.ts';
import { buildStatus, prereqWarningFor } from '../student/status.ts';
import { buildSuggestions } from '../student/suggestions.ts';
import { SAMPLE_CURRICULUM } from './sampleCurriculum.ts';

describe('örnek dönem', () => {
  const term = buildDemoTerm();

  it('geçerli, örnek olarak işaretli, puanları "örnek" kaynaklı', () => {
    expect(parseTerm(JSON.parse(JSON.stringify(term))).demo).toBe(true);
    expect(term.courses.length).toBeGreaterThan(15);
    expect(term.courses.every((c) => c.difficulty?.source === 'ornek')).toBe(true);
    expect(term.difficultyInfo?.method).toMatch(/Örnek/);
  });

  it('public/data/demo.json güncel (npm run demo)', () => {
    const onDisk = JSON.parse(readFileSync('public/data/demo.json', 'utf8'));
    expect(onDisk).toEqual(JSON.parse(JSON.stringify(term)));
  });

  it('örnek öğrenci: alttan, müfredat, ön koşul uyarısı ve seçmeli önerileri çıkar', () => {
    const status = buildStatus(parseCurriculum(SAMPLE_CURRICULUM));
    const s = buildSuggestions(status, term);
    expect(s.autoRequired).toEqual(['MATH 102']);
    expect(s.curriculum).toEqual(['CMPE 212', 'CMPE 232', 'ENG 202', 'MATH 202']);
    const math202 = term.courses.find((c) => c.code === 'MATH 202')!;
    expect(prereqWarningFor(math202, status)).toMatch(/MATH 102/);
    const faculty = s.electiveSlots.find((e) => e.slot === 'CMPE Fakülte Listesi')!;
    expect(faculty.known).toBe(true);
    expect(faculty.options.length).toBeGreaterThan(3);
    expect(s.electiveSlots.find((e) => e.slot === 'Tüm Seçmeli Dersler Listesi')?.options).toContain(
      'SPAN 101',
    );
  });

  it('önerilen sepetle çakışmasız program çıkar', () => {
    const cart = ['MATH 102', 'CMPE 212', 'CMPE 232', 'ENG 202', 'MATH 202'].map((courseCode) => ({
      courseCode,
      required: true,
      allowCrossLab: false,
      pinnedSectionIds: [],
      excludedSectionIds: [],
    }));
    const r = solve({ courses: term.courses, cart, prefs: DEFAULT_PREFS });
    expect(r.schedules.length).toBeGreaterThan(0);
    expect(r.schedules[0]!.conflictSlots).toEqual([]);
  });
});
