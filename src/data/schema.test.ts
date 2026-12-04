import { parseTerm, type Term } from './schema.ts';

const validTerm: Term = {
  id: '2026-1',
  label: '2026-2027 Güz',
  updatedAt: '2026-12-04',
  courses: [
    {
      code: 'CMPE 351',
      name: 'Veritabanı Sistemleri',
      sourceUrl: 'https://ects.bilgi.edu.tr/Course/Schedule?catalog_courseId=27656325',
      prereqText: 'CMPE 101',
      sections: [
        {
          id: 'CMPE 351.02',
          code: '02',
          parent: null,
          online: false,
          sessions: [{ day: 4, hours: [9, 10, 11], room: 'S-E1 305', instructors: ['Mehmet Ali Bayram'] }],
        },
        {
          id: 'CMPE 351.02/0201',
          code: '02/0201',
          parent: '02',
          online: false,
          sessions: [{ day: 2, hours: [11, 12], room: 'S-E3 306', instructors: ['Yeşim Yiğitbaşı'] }],
        },
      ],
    },
  ],
};

const clone = (): Term => structuredClone(validTerm);

describe('parseTerm', () => {
  it('geçerli dönemi aynen döndürür', () => {
    expect(parseTerm(clone())).toEqual(validTerm);
  });

  it('09:00 öncesi saati reddeder', () => {
    const t = clone();
    t.courses[0]!.sections[0]!.sessions[0]!.hours = [8];
    expect(() => parseTerm(t)).toThrow();
  });

  it('22:00 sonrası saati reddeder', () => {
    const t = clone();
    t.courses[0]!.sections[0]!.sessions[0]!.hours = [23];
    expect(() => parseTerm(t)).toThrow();
  });

  it('7 numaralı günü reddeder', () => {
    const t = clone() as unknown as { courses: { sections: { sessions: { day: number }[] }[] }[] };
    t.courses[0]!.sections[0]!.sessions[0]!.day = 7;
    expect(() => parseTerm(t)).toThrow();
  });

  it('teori şubesi olmayan labı açıklayıcı mesajla reddeder', () => {
    const t = clone();
    t.courses[0]!.sections = t.courses[0]!.sections.filter((s) => s.code !== '02');
    expect(() => parseTerm(t)).toThrow("CMPE 351: 02/0201 section'ının teori section'ı 02 bulunamadı");
  });

  it('nesne olmayan girdiyi reddeder', () => {
    expect(() => parseTerm(null)).toThrow();
  });
});
