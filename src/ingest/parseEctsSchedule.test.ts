import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEctsSchedule } from './parseEctsSchedule.ts';

function load(name: string): Document {
  const html = readFileSync(resolve(process.cwd(), 'tests/fixtures', name), 'utf8');
  return new DOMParser().parseFromString(html, 'text/html');
}

const url = 'https://ects.bilgi.edu.tr/Course/Schedule?catalog_courseId=27656325';

describe('parseEctsSchedule — gerçek CMPE 351 sayfası', () => {
  const c = parseEctsSchedule(load('ects-cmpe351-2026-1.html'), url);
  const sec = (code: string) => c.sections.find((s) => s.code === code)!;

  it('ders kodu, adı, ön koşul ve kısıtı okur', () => {
    expect(c.code).toBe('CMPE 351');
    expect(c.name).toBe('Veritabanı Sistemleri');
    expect(c.prereqText).toBe('CMPE 101');
    expect(c.restrictionText).toBe('COMP 381 veya MIS 302');
    expect(c.sourceUrl).toBe(url);
  });

  it('tüm şubeleri bulur', () => {
    expect(c.sections.map((s) => s.code).sort()).toEqual(['01', '01/0101', '01/0102', '02', '02/0201']);
  });

  it('teori şubesinin gün/saat/derslik/hocasını okur', () => {
    expect(sec('02')).toMatchObject({ id: 'CMPE 351.02', parent: null, online: false });
    expect(sec('02').sessions).toEqual([
      { day: 4, hours: [9, 10, 11], room: 'S-E1 305', instructors: ['Mehmet Ali Bayram'] },
    ]);
    expect(sec('01')).toMatchObject({
      parent: null,
      sessions: [{ day: 4, hours: [14, 15, 16], room: 'S-ÇSM 201' }],
    });
  });

  it('lab şubelerini teori şubesine bağlar', () => {
    expect(sec('02/0201')).toMatchObject({
      parent: '02',
      sessions: [{ day: 2, hours: [11, 12], room: 'S-E3 306' }],
    });
    expect(sec('01/0101').sessions[0]).toMatchObject({ day: 3, hours: [12, 13] });
    expect(sec('01/0102').sessions[0]).toMatchObject({ day: 0, hours: [16, 17] });
  });
});

describe('parseEctsSchedule — sentetik kenar durumları', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const c = parseEctsSchedule(load('ects-synthetic.html'), 'https://x');
  const sec = (code: string) => c.sections.find((s) => s.code === code)!;

  it('aynı hücredeki iki paneli ayrı şubelere dağıtır', () => {
    expect(sec('01').sessions[0]).toMatchObject({ day: 0, hours: [9, 10] });
    expect(sec('02').sessions[0]).toMatchObject({ day: 0, hours: [9], room: 'S-E1 102' });
  });

  it('birden çok hocayı okur', () => {
    expect(sec('01').sessions[0]!.instructors).toEqual(['Ali Veli', 'Ayşe Fatma']);
  });

  it('colspan sonrası gün indeksini doğru hesaplar', () => {
    expect(sec('03').sessions[0]).toMatchObject({ day: 3, hours: [9] });
  });

  it('online şubeyi saatsiz işaretler', () => {
    expect(sec('04')).toMatchObject({ online: true, sessions: [] });
  });

  it('ayrıştırılamayan paneli uyarıyla atlar', () => {
    expect(c.sections).toHaveLength(4);
    expect(warn).toHaveBeenCalled();
  });
});
