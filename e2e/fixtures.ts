import type { Page } from '@playwright/test';

const sec = (course: string, code: string, day: number, hours: number[], room = 'S-E1 101') => ({
  id: `${course}.${code}`,
  code,
  parent: code.includes('/') ? code.split('/')[0] : null,
  online: false,
  sessions: [{ day, hours, room, instructors: ['Deneme Hoca'] }],
});

export const TERM = {
  id: '2026-1',
  label: '2026-2027 Güz',
  updatedAt: '2026-12-04',
  startDate: '2027-01-25',
  endDate: '2027-04-22',
  // G-183: Cuma tatili; ICS'te EXDATE olarak görünmeli
  holidays: ['2027-03-05'],
  courses: [
    {
      code: 'CMPE 351',
      name: 'Veritabanı Sistemleri',
      sourceUrl: 'https://x',
      sections: [
        sec('CMPE 351', '01', 4, [14, 15, 16]),
        sec('CMPE 351', '01/0101', 3, [12, 13]),
        sec('CMPE 351', '02', 4, [9, 10, 11]),
        sec('CMPE 351', '02/0201', 2, [11, 12]),
      ],
    },
    {
      code: 'CMPE 321',
      name: 'Computer Architecture',
      sourceUrl: 'https://x',
      sections: [sec('CMPE 321', '01', 1, [14, 15, 16]), sec('CMPE 321', '01/0102', 4, [15])],
    },
  ],
};

/** Statik veri isteklerini test verisiyle karşılar (gerçek ECTS'e hiç gidilmez). */
export async function mockData(page: Page) {
  await page.route('**/data/terms.json', (r) =>
    r.fulfill({ json: [{ id: TERM.id, label: TERM.label, updatedAt: TERM.updatedAt }] }),
  );
  await page.route('**/data/2026-1.json', (r) => r.fulfill({ json: TERM }));
}
