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

describe('exportPage — veri kalitesi korumaları', () => {
  const base = readFileSync(resolve(process.cwd(), 'tests/fixtures/ects-cmpe351-2026-1.html'), 'utf8');
  const url = 'https://ects.bilgi.edu.tr/Course/Schedule?catalog_courseId=27656325';

  it('dönem kimliğini dosyaya yazar', () => {
    const out = exportPage(load('ects-cmpe351-2026-1.html'), url);
    if (!out.ok) throw new Error(out.error);
    expect(JSON.parse(out.json).termId).toBe('2026-1');
  });

  it('şube filtresi açıkken reddeder', () => {
    const doc = new DOMParser().parseFromString(
      base.replace('value="CourseCode_"', 'value="CourseCode_02"'),
      'text/html',
    );
    expect(exportPage(doc, url)).toEqual({
      ok: false,
      error: "Önce 'All Sections' görünümünü seç; şu an yalnızca bir section görünüyor.",
    });
  });

  it('panel varken hiç şube okunamazsa reddeder', () => {
    const doc = new DOMParser().parseFromString(base.replace(/CMPE 351\.(\d)/g, 'CMPE 351-$1'), 'text/html');
    const out = exportPage(doc, url);
    expect(out.ok).toBe(false);
  });
});
