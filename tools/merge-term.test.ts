import type { Course } from '../src/data/schema.ts';
import { consistencyWarnings, mergeCourses } from './merge-term.ts';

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
    const first = { ...course('CMPE 351', [lecture('CMPE 351', '01')]), termId: '2026-1' };
    const second = { ...course('CMPE 351', [lecture('CMPE 351', '02')]), termId: '2026-1' };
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

describe('mergeCourses — ders detayları', () => {
  const detail = {
    ects: 6,
    year: 3,
    theoryHours: 3,
    practiceHours: 2,
    workloadHours: 153,
    assessment: [],
    prereqCodes: ['CMPE 101'],
    weeklyTopics: [],
  };

  it('detayı ders koduna göre ekler', () => {
    const { term } = mergeCourses([course('CMPE 351')], meta, [
      { code: 'CMPE 351', academicYear: 2026, detail },
    ]);
    expect(term.courses[0]!.detail).toEqual(detail);
  });

  it('detayı olmayan dersi uyarır, durmaz', () => {
    const { warnings } = mergeCourses([course('CMPE 351')], meta, []);
    expect(warnings).toContain('CMPE 351: detay sayfası yok (zorluk ve ön koşul bilgisi eksik kalacak).');
  });

  it('başka akademik yıla ait detayı reddeder', () => {
    expect(() =>
      mergeCourses([course('CMPE 351')], meta, [{ code: 'CMPE 351', academicYear: 2025, detail }]),
    ).toThrow('CMPE 351: detay dosyası 2025 akademik yılına ait, beklenen 2026');
  });
});

describe('mergeCourses — zorluk puanları', () => {
  const detail = (h: number) => ({
    ects: 6,
    year: 3,
    theoryHours: 3,
    practiceHours: 2,
    workloadHours: h,
    assessment: [{ type: 'Proje', count: 1, percent: 100 }],
    prereqCodes: [],
    weeklyTopics: [],
  });
  const rating = (code: string, score: number) => ({
    code,
    components: [{ type: 'Proje', score, reason: 'r' }],
  });

  it('detay + puan olan derse zorluk ekler (yük yüzdeliği dönem içinden)', () => {
    const { term } = mergeCourses(
      [course('A 1'), course('B 1')],
      meta,
      [
        { code: 'A 1', academicYear: 2026, detail: detail(100) },
        { code: 'B 1', academicYear: 2026, detail: detail(200) },
      ],
      [rating('A 1', 5), rating('B 1', 5)],
    );
    expect(term.courses.map((c) => c.difficulty?.workloadScore)).toEqual([1, 10]);
    expect(term.courses[0]!.difficulty?.overall).toBe(4.2);
  });

  it('detayı olmayan dersin puanını uyarıyla atlar', () => {
    const { term, warnings } = mergeCourses([course('A 1')], meta, [], [rating('A 1', 5)]);
    expect(term.courses[0]!.difficulty).toBeUndefined();
    expect(warnings).toContain('A 1: zorluk puanı var ama detay sayfası yok; puan atlandı.');
  });
});

describe('mergeCourses — seçmeli listeleri', () => {
  const page = (n: number, codes: string[], academicYear = 2026) => ({
    name: 'CMPE Fakülte Listesi',
    academicYear,
    page: n,
    pageCount: 2,
    total: 3,
    filtered: false,
    codes,
  });

  it('aynı listenin sayfalarını birleştirir', () => {
    const { term, warnings } = mergeCourses([], meta, undefined, undefined, [
      page(1, ['A 101', 'B 101']),
      page(2, ['C 101']),
    ]);
    expect(term.electiveLists).toEqual([
      { name: 'CMPE Fakülte Listesi', codes: ['A 101', 'B 101', 'C 101'] },
    ]);
    expect(warnings).toEqual([]);
  });

  it('eksik sayfayı uyarır', () => {
    const { warnings } = mergeCourses([], meta, undefined, undefined, [page(1, ['A 101', 'B 101'])]);
    expect(warnings).toContain('CMPE Fakülte Listesi: 2 sayfadan 1 tanesi var (eksik: 2).');
  });

  it('başka akademik yılın listesini reddeder', () => {
    expect(() => mergeCourses([], meta, undefined, undefined, [page(1, [], 2025)])).toThrow(
      'CMPE Fakülte Listesi: liste 2025 akademik yılına ait, beklenen 2026',
    );
  });
});

describe('mergeCourses — seçmeli liste toplamı ve eski dosyalar', () => {
  it('birleşik ders sayısı sayfadaki toplamla uyuşmazsa uyarır', () => {
    const p1 = {
      name: 'L',
      academicYear: 2026,
      page: 1,
      pageCount: 1,
      total: 3,
      filtered: false,
      codes: ['A 101', 'B 101'],
    };
    const { warnings } = mergeCourses([], meta, undefined, undefined, [p1]);
    expect(warnings).toContain('L: sayfada 3 ders yazıyor, dosyalarda 2 ders var.');
  });

  it('dönem kimliği olmayan (eski) program dosyasını uyarır', () => {
    const { warnings } = mergeCourses([course('CMPE 351')], meta);
    expect(warnings).toContain(
      'CMPE 351: dosyada dönem kimliği yok (eski dışa aktarım olabilir); yeniden dışa aktar.',
    );
  });
});

describe('M7 — zorluk puanı eşleşme uyarıları', () => {
  const detail = {
    ects: 6,
    year: 3,
    theoryHours: 3,
    practiceHours: 2,
    workloadHours: 150,
    assessment: [
      { type: 'Proje', count: 1, percent: 50 },
      { type: 'Dönem Sonu Sınavı', count: 1, percent: 50 },
    ],
    prereqCodes: [],
    weeklyTopics: [],
  };
  it('puanlanan kalemler notun %90ından azını kapsıyorsa uyarır', () => {
    const { warnings } = mergeCourses(
      [{ ...course('A 1'), termId: '2026-1' }],
      meta,
      [{ code: 'A 1', academicYear: 2026, detail }],
      [
        {
          code: 'A 1',
          components: [
            { type: 'Proje', score: 5, reason: 'r' },
            { type: 'Final', score: 6, reason: 'r' },
          ],
        },
      ],
    );
    expect(warnings).toContain(
      "A 1: zorluk puanı notun yalnızca %50'sini kapsıyor (eşleşmeyen kalem: Final).",
    );
  });
  it('dönemde olmayan dersin puanını uyarır', () => {
    const { warnings } = mergeCourses(
      [],
      meta,
      [],
      [{ code: 'YOK 1', components: [{ type: 'Proje', score: 5, reason: 'r' }] }],
    );
    expect(warnings).toContain('YOK 1: zorluk puanı var ama ders bu dönemde yok.');
  });
});

describe('mergeCourses — dönem tarihleri', () => {
  it('başlangıç ve bitiş tarihini dönem dosyasına yazar', () => {
    const { term } = mergeCourses([], { ...meta, startDate: '2027-01-25', endDate: '2027-04-22' });
    expect(term).toMatchObject({ startDate: '2027-01-25', endDate: '2027-04-22' });
  });
  it('geçersiz tarih biçimini reddeder', () => {
    expect(() => mergeCourses([], { ...meta, startDate: '25.01.2027', endDate: '2027-04-22' })).toThrow();
  });
});

describe('mergeCourses — hoca geri bildirimi', () => {
  it('section türü olmayan eski dosyalara türü yazar', () => {
    const c = {
      ...course('CMPE 351', [lecture('CMPE 351', '01'), { ...lecture('CMPE 351', '01/0101'), parent: '01' }]),
      termId: '2026-1',
    };
    const { term } = mergeCourses([c], meta);
    expect(term.courses[0]!.sections.map((s) => s.kind)).toEqual(['teori', 'uygulama']);
  });

  it('ön koşul ifadesini veri hazırlanırken çözümleyip yapılandırılmış olarak saklar', () => {
    const c = {
      ...course('CMPE 302'),
      prereqText: '( MATH 217 veya MATH 259 ) ve MATH 240',
      termId: '2026-1',
    };
    const { term } = mergeCourses([c], meta);
    expect(term.courses[0]!.prereq).toEqual({
      type: 'and',
      items: [
        {
          type: 'or',
          items: [
            { type: 'course', code: 'MATH 217' },
            { type: 'course', code: 'MATH 259' },
          ],
        },
        { type: 'course', code: 'MATH 240' },
      ],
    });
  });

  it('ders kodu içermeyen ön koşul metnini uyarır (erken yakalama)', () => {
    const c = { ...course('CMPE 302'), prereqText: 'Bölüm başkanı onayı', termId: '2026-1' };
    const { term, warnings } = mergeCourses([c], meta);
    expect(term.courses[0]!.prereq).toBeUndefined();
    expect(warnings).toContain(
      'CMPE 302: ön koşul metni ders kodu içermiyor, olduğu gibi gösterilecek: "Bölüm başkanı onayı"',
    );
  });

  it('zorluk puanının kaynağını veriye yazar', () => {
    const detail = {
      ects: 6,
      year: 3,
      theoryHours: 3,
      practiceHours: 2,
      workloadHours: 150,
      assessment: [{ type: 'Proje', count: 1, percent: 100 }],
      prereqCodes: [],
      weeklyTopics: [],
    };
    const { term } = mergeCourses(
      [{ ...course('A 1'), termId: '2026-1' }],
      meta,
      [{ code: 'A 1', academicYear: 2026, detail }],
      [{ code: 'A 1', components: [{ type: 'Proje', score: 5, reason: 'r' }] }],
    );
    expect(term.courses[0]!.difficulty?.source).toBe('mufredat-tahmini');
    expect(term.difficultyInfo).toMatchObject({ method: expect.stringContaining('müfredat') });
  });
});

describe('mergeCourses — section türü düzeltme dosyası (faz 3 I6)', () => {
  const c = () => ({
    ...course('PHYS 101', [
      lecture('PHYS 101', '01'),
      { ...lecture('PHYS 101', '01/0101'), parent: '01' },
      { ...lecture('PHYS 101', '01/0111'), parent: '01' },
    ]),
    termId: '2026-1',
  });
  it('dosyadaki türleri uygular', () => {
    const { term } = mergeCourses([c()], meta, undefined, undefined, undefined, {
      'PHYS 101.01/0101': 'lab',
      'PHYS 101.01/0111': 'ps',
    });
    expect(term.courses[0]!.sections.map((s) => s.kind)).toEqual(['teori', 'lab', 'ps']);
  });
  it('bilinmeyen section ya da geçersiz türü uyarır', () => {
    const { warnings } = mergeCourses([c()], meta, undefined, undefined, undefined, {
      'PHYS 101.09/0901': 'lab',
      'PHYS 101.01/0101': 'deney' as never,
    });
    expect(warnings).toContain('section-kinds: PHYS 101.09/0901 bu dönemde yok.');
    expect(warnings).toContain(
      'section-kinds: PHYS 101.01/0101 için geçersiz tür "deney" (lab, ps, uygulama, teori olmalı).',
    );
  });
});

describe('consistencyWarnings (veri tutarlılığı)', () => {
  const at = (code: string, id: string, room: string, who: string): Course['sections'][number] => ({
    id: `${code}.${id}`,
    code: id,
    parent: null,
    online: false,
    sessions: [{ day: 0, hours: [9, 10], room, instructors: [who] }],
  });
  it('aynı saatte aynı derslikte iki ders ve iki yerde aynı hoca', () => {
    const term = mergeCourses(
      [
        course('AA 101', [at('AA 101', '01', 'S-E1 101', 'Dr. X')]),
        course('BB 101', [at('BB 101', '01', 'S-E1 101', 'Dr. Y')]),
        course('CC 101', [at('CC 101', '01', 'S-E2 202', 'Dr. X')]),
      ],
      meta,
    ).term;
    const w = consistencyWarnings(term);
    expect(w).toContain('Derslik: S-E1 101 Pazartesi 09:00 — AA 101.01, BB 101.01 (çapraz liste olabilir)');
    expect(w).toContain('Hoca: Dr. X Pazartesi 09:00 iki yerde — AA 101.01 (S-E1 101), CC 101.01 (S-E2 202)');
    expect(w.some((x) => x.includes('10:00'))).toBe(false); // aynı çakışma her saat için tekrar yazılmaz
  });
  it('tutarlı veride uyarı yok', () => {
    const term = mergeCourses([course('AA 101', [at('AA 101', '01', 'S-E1 101', 'Dr. X')])], meta).term;
    expect(consistencyWarnings(term)).toEqual([]);
  });
});
