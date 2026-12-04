import type { Course } from '../src/data/schema.ts';
import { mergeCourses } from './merge-term.ts';

const meta = { id: '2026-1', label: '2026-2027 Güz', updatedAt: '2026-12-04' };

const course = (code: string, sections: Course['sections'] = []): Course => ({
  code,
  name: code + ' adı',
  sourceUrl: 'https://x',
  sections,
});

const lecture = (code: string, id: string): Course['sections'][number] => ({
  id: `${code}.${id}`,
  code: id,
  parent: null,
  online: false,
  sessions: [{ day: 0, hours: [9], room: 'R', instructors: [] }],
});

describe('mergeCourses', () => {
  it('dersleri koda göre sıralar ve meta bilgiyi yazar', () => {
    const { term } = mergeCourses([course('MATH 101'), course('CMPE 351')], meta);
    expect(term.courses.map((c) => c.code)).toEqual(['CMPE 351', 'MATH 101']);
    expect(term).toMatchObject(meta);
  });

  it('aynı ders iki kez gelirse sonuncusu kazanır ve uyarı verir', () => {
    const first = course('CMPE 351', [lecture('CMPE 351', '01')]);
    const second = course('CMPE 351', [lecture('CMPE 351', '02')]);
    const { term, warnings } = mergeCourses([first, second], meta);
    expect(term.courses).toHaveLength(1);
    expect(term.courses[0]!.sections[0]!.code).toBe('02');
    expect(warnings).toEqual(['CMPE 351 iki kez geldi; sonuncusu kullanıldı.']);
  });

  it('geçersiz dersi ders koduyla birlikte hata vererek reddeder', () => {
    const bad = course('CMPE 351', [
      { id: 'CMPE 351.02/0201', code: '02/0201', parent: '02', online: false, sessions: [] },
    ]);
    expect(() => mergeCourses([bad], meta)).toThrow(/CMPE 351/);
  });
});

describe('mergeCourses — dönem kontrolü', () => {
  it('başka döneme ait dosyayı reddeder', () => {
    const c = { ...course('CMPE 351'), termId: '2025-1' };
    expect(() => mergeCourses([c], meta)).toThrow('CMPE 351: dosya 2025-1 dönemine ait, beklenen 2026-1');
  });

  it('dönem kimliğini çıktıya taşımaz', () => {
    const c = { ...course('CMPE 351'), termId: '2026-1' };
    expect(mergeCourses([c], meta).term.courses[0]).not.toHaveProperty('termId');
  });
});
