// Faz 1 incelemesi I4–I5 regresyon testleri.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEctsSchedulePage } from './parseEctsSchedule.ts';

const load = (name: string) =>
  new DOMParser().parseFromString(
    readFileSync(resolve(process.cwd(), 'tests/fixtures', name), 'utf8'),
    'text/html',
  );

describe('parseEctsSchedulePage — bağlam', () => {
  it('seçili dönemi ve tüm şubeler görünümünü okur', () => {
    const r = parseEctsSchedulePage(load('ects-cmpe351-2026-1.html'), 'https://x');
    expect(r.termId).toBe('2026-1');
    expect(r.allSections).toBe(true);
    expect(r.course.ects).toBe(6);
    expect(r.warnings).toEqual([]);
  });

  it('şube filtresi açıksa allSections false', () => {
    const html = readFileSync(
      resolve(process.cwd(), 'tests/fixtures/ects-cmpe351-2026-1.html'),
      'utf8',
    ).replace('value="CourseCode_"', 'value="CourseCode_02"');
    const r = parseEctsSchedulePage(new DOMParser().parseFromString(html, 'text/html'), 'https://x');
    expect(r.allSections).toBe(false);
  });

  it('ayrıştırılamayan paneller uyarı listesine girer', () => {
    const r = parseEctsSchedulePage(load('ects-synthetic.html'), 'https://x');
    expect(r.warnings.some((w) => w.includes('BOZUK PANEL'))).toBe(true);
  });
});

describe('parseEctsSchedulePage — gün sütunları başlıktan', () => {
  it('başlıkta bir gün 2 alt sütuna bölünmüşse sonraki günler kaymaz', () => {
    const html = `<html><body><h1 class="panel-title"><a>XY 101</a> | <a>Deneme</a></h1>
      <table class="table table-bordered"><tbody>
      <tr><th>Saat</th><th>Pazartesi</th><th colspan="2">Salı</th><th>Çarşamba</th><th>Perşembe</th><th>Cuma</th><th>Cumartesi</th><th>Pazar</th></tr>
      <tr><td>09:00</td><td colspan="1"></td>
        <td colspan="1"><div class="panel"><b>XY 101.01</b><br> R1 <br><span>A</span></div></td>
        <td colspan="1"><div class="panel"><b>XY 101.02</b><br> R2 <br><span>B</span></div></td>
        <td colspan="1"><div class="panel"><b>XY 101.03</b><br> R3 <br><span>C</span></div></td>
        <td></td><td></td><td></td><td></td></tr>
      </tbody></table></body></html>`;
    const r = parseEctsSchedulePage(new DOMParser().parseFromString(html, 'text/html'), 'https://x');
    const day = (c: string) => r.course.sections.find((s) => s.code === c)!.sessions[0]!.day;
    expect([day('01'), day('02'), day('03')]).toEqual([1, 1, 2]);
  });
});

describe('parseEctsSchedulePage — "Ön Koşullar" satırı', () => {
  it('etiketsiz div metninden gruplu ön koşulu okur', () => {
    const html = readFileSync(
      resolve(process.cwd(), 'tests/fixtures/ects-cmpe351-2026-1.html'),
      'utf8',
    ).replace(
      '<div> Özel Koşul : <label> CMPE 101 </label> </div>',
      '<div> Ön Koşullar : <label> ( MATH 217 veya MATH 259 ) ve MATH 240 </label> </div>',
    );
    const r = parseEctsSchedulePage(new DOMParser().parseFromString(html, 'text/html'), 'https://x');
    expect(r.course.prereqText).toBe('( MATH 217 veya MATH 259 ) ve MATH 240');
  });
});
