// Hoca geri bildirimi: section türü, ön koşulların veri hazırlarken çözümlenmesi, zorluk kaynağı.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { sectionKind } from './data/schema.ts';
import { parseEctsSchedulePage } from './ingest/parseEctsSchedule.ts';
import { buildOptions } from './solver/options.ts';
import { course, sec } from './test-data/courses.ts';

describe('section türü', () => {
  it('ayrıştırıcı teori ve uygulama (lab/PS) türünü yazar', () => {
    const html = readFileSync(resolve(process.cwd(), 'tests/fixtures/ects-cmpe351-2026-1.html'), 'utf8');
    const r = parseEctsSchedulePage(new DOMParser().parseFromString(html, 'text/html'), 'https://x');
    const kind = (c: string) => r.course.sections.find((s) => s.code === c)!.kind;
    expect(kind('02')).toBe('teori');
    expect(kind('02/0201')).toBe('uygulama');
  });

  it("tür yazılmamış eski veride türü üst section'dan çıkarır", () => {
    expect(sectionKind({ parent: null })).toBe('teori');
    expect(sectionKind({ parent: '01' })).toBe('uygulama');
    expect(sectionKind({ parent: '01', kind: 'ps' })).toBe('ps');
  });

  it("bir teori section'ının hem lab hem PS'i varsa her birinden bir tane seçilir", () => {
    const c = course('PHYS 101', [
      sec('PHYS 101', '01', [[0, [9, 10]]]),
      { ...sec('PHYS 101', '01/0101', [[1, [9]]]), kind: 'lab' as const },
      { ...sec('PHYS 101', '01/0102', [[1, [10]]]), kind: 'lab' as const },
      { ...sec('PHYS 101', '01/0111', [[2, [9]]]), kind: 'ps' as const },
    ]);
    const ids = buildOptions(c)
      .map((o) => o.sectionIds.join('+'))
      .sort();
    expect(ids).toEqual([
      'PHYS 101.01+PHYS 101.01/0101+PHYS 101.01/0111',
      'PHYS 101.01+PHYS 101.01/0102+PHYS 101.01/0111',
    ]);
  });
});
