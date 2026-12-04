import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { exportPage } from './exportPage.ts';

const load = (name: string) =>
  new DOMParser().parseFromString(
    readFileSync(resolve(process.cwd(), 'tests/fixtures', name), 'utf8'),
    'text/html',
  );

describe('exportPage', () => {
  it('ders programı sayfasını <KOD>.schedule.json olarak verir', () => {
    const url = 'https://ects.bilgi.edu.tr/Course/Schedule?catalog_courseId=27656325';
    const out = exportPage(load('ects-cmpe351-2026-1.html'), url);
    expect(out).toMatchObject({ ok: true, filename: 'CMPE_351.schedule.json' });
    if (out.ok) expect(JSON.parse(out.json).sections).toHaveLength(5);
  });

  it('desteklenmeyen sayfada açıklayıcı hata verir', () => {
    const doc = new DOMParser().parseFromString('<p>x</p>', 'text/html');
    expect(exportPage(doc, 'https://www.bilgi.edu.tr/')).toEqual({
      ok: false,
      error: 'Bu bir ECTS ders programı sayfası değil',
    });
  });
});
