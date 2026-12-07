import type { Term } from '../src/data/schema.ts';
import { course, sec } from '../src/test-data/courses.ts';
import {
  difficultyTemplate,
  mergeSummaryMarkdown,
  sectionKindCandidates,
  unparsedPrereqs,
} from './merge-report.ts';

const term: Term = {
  id: '2026-2',
  label: '2026-2027 Bahar',
  updatedAt: '2026-12-08',
  courses: [
    {
      ...course('A 101', [sec('A 101', '01', [[0, [9]]]), sec('A 101', '02', [[1, [9]]])]),
      prereqText: 'CMPE 100',
    },
    { ...course('A 102', [sec('A 102', '01', [[0, [10]]])]), prereqText: 'Bölüm onayı' },
    { ...course('A 103', [sec('A 103', '01', [[0, [11]]])]), difficulty: { overall: 4 } } as never,
  ],
};

describe('merge raporları', () => {
  it('G-132: çözümlenemeyen ön koşulları listeler', () => {
    expect(unparsedPrereqs(term)).toEqual([{ code: 'A 102', text: 'Bölüm onayı' }]);
  });
  it('G-141: puansız dersler için şablon', () => {
    expect(difficultyTemplate(term).map((x) => x.code)).toEqual(['A 101', 'A 102']);
  });
  it('G-131: Markdown özet sayıları ve uyarıları içerir', () => {
    const md = mergeSummaryMarkdown(term, ['X uyarısı']);
    expect(md).toContain('- Ders: 3');
    expect(md).toContain('- Section: 4');
    expect(md).toContain('- X uyarısı');
    expect(md).toContain('- A 102: Bölüm onayı');
  });
  it('G-130: türü belli olmayan alt section adayları', () => {
    const t: Term = {
      ...term,
      courses: [
        course('C 201', [
          sec('C 201', '01', [[0, [9]]]),
          sec('C 201', '01/0101', [[1, [9]]]),
          { ...sec('C 201', '01/0102', [[2, [9]]]), kind: 'lab' },
        ]),
      ],
    };
    expect(sectionKindCandidates(t)).toEqual({ 'C 201.01/0101': '' });
  });
  it('G-127: eski sürümlü dışa aktarmaları bulur, sürüm alanını ayırır', async () => {
    const { oldExports, stripExportVersion } = await import('./merge-report.ts');
    expect(
      oldExports([
        { name: 'a.schedule.json', data: {} },
        { name: 'b.schedule.json', data: { exportVersion: 2 } },
      ]),
    ).toEqual(['a.schedule.json']);
    expect(stripExportVersion({ exportVersion: 2, code: 'X' })).toEqual({ code: 'X' });
  });
});
