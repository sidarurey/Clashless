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
      error: 'Bu bir ECTS ders programı, ders detay ya da seçmeli liste sayfası değil',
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

describe('exportPage — ders detay sayfası', () => {
  it('<KOD>.detail.json olarak akademik yılla verir', () => {
    const out = exportPage(
      load('ects-cmpe351-detail-2026-1.html'),
      'https://ects.bilgi.edu.tr/Course/Detail?catalog_courseId=27656325',
    );
    if (!out.ok) throw new Error(out.error);
    expect(out.filename).toBe('CMPE_351.detail.json');
    const data = JSON.parse(out.json);
    expect(data).toMatchObject({ code: 'CMPE 351', academicYear: 2026, detail: { workloadHours: 153 } });
  });
});

describe('exportPage — seçmeli liste sayfası', () => {
  it('<liste>.p<sayfa>.elective.json', () => {
    const out = exportPage(
      load('ects-elective-cmpe-fakulte.html'),
      'https://ects.bilgi.edu.tr/Elective/Detail?catalog_electiveId=214209',
    );
    if (!out.ok) throw new Error(out.error);
    expect(out.filename).toBe('CMPE_Fakulte_Listesi.p1.elective.json');
    expect(JSON.parse(out.json)).toMatchObject({ name: 'CMPE Fakülte Listesi', page: 1, pageCount: 2 });
    expect(out.warnings).toEqual(['Bu liste 2 sayfa; diğer sayfaları da açıp yer imine tıkla.']);
  });
});

describe('exportPage — seçmeli liste filtresi', () => {
  it('filtreli liste görünümünü reddeder', () => {
    const html = readFileSync(
      resolve(process.cwd(), 'tests/fixtures/ects-elective-cmpe-fakulte.html'),
      'utf8',
    ).replace('<option value="CMPE">CMPE</option>', '<option value="CMPE" selected="selected">CMPE</option>');
    const out = exportPage(
      new DOMParser().parseFromString(html, 'text/html'),
      'https://ects.bilgi.edu.tr/Elective/Detail?catalog_electiveId=214209',
    );
    expect(out).toEqual({
      ok: false,
      error: 'Önce liste filtrelerini (dönem, ders kodu, dil) temizle; şu an listenin bir kısmı görünüyor.',
    });
  });
});

describe('M11 — Türkçe dosya adları', () => {
  it('Türkçe harfleri ASCII karşılığına çevirir (çakışmasın diye _ yapmaz)', () => {
    const out = exportPage(
      load('ects-elective-cmpe-fakulte.html'),
      'https://ects.bilgi.edu.tr/Elective/Detail?catalog_electiveId=214209',
    );
    if (!out.ok) throw new Error(out.error);
    expect(out.filename).toBe('CMPE_Fakulte_Listesi.p1.elective.json');
  });
});
