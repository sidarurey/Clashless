import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEctsElectiveList } from './parseEctsElectiveList.ts';

const html = readFileSync(resolve(process.cwd(), 'tests/fixtures/ects-elective-cmpe-fakulte.html'), 'utf8');
const load = (h: string) => new DOMParser().parseFromString(h, 'text/html');

describe('parseEctsElectiveList', () => {
  const r = parseEctsElectiveList(load(html));

  it('liste adı, akademik yıl, sayfa ve toplam sonuç', () => {
    expect(r).toMatchObject({
      name: 'CMPE Fakülte Listesi',
      academicYear: 2026,
      page: 1,
      pageCount: 2,
      total: 35,
    });
  });

  it('sayfadaki ders kodları', () => {
    expect(r.codes).toHaveLength(30);
    expect(r.codes).toContain('CMPE 305');
    expect(r.codes).toContain('EEEN 204');
  });

  it('2. sayfa numarasını okur', () => {
    const p2 = html.replace(
      '<li class="active" title="1"><a href="javascript:">1</a></li><li title="2">',
      '<li title="1"><a href="#">1</a></li><li class="active" title="2">',
    );
    expect(parseEctsElectiveList(load(p2)).page).toBe(2);
  });

  it('liste sayfası değilse hata', () => {
    expect(() => parseEctsElectiveList(load('<p>x</p>'))).toThrow('ECTS seçmeli liste sayfası değil');
  });

  it('filtre yokken filtered false; ders kodu ya da dönem filtresi seçiliyse true', () => {
    expect(r.filtered).toBe(false);
    const byCode = html.replace(
      '<option value="CMPE">CMPE</option>',
      '<option value="CMPE" selected="selected">CMPE</option>',
    );
    expect(parseEctsElectiveList(load(byCode)).filtered).toBe(true);
    const byTerm = html
      .replace('<option selected="selected" value="-1">', '<option value="-1">')
      .replace('<option value="20">Bahar', '<option value="20" selected="selected">Bahar');
    expect(parseEctsElectiveList(load(byTerm)).filtered).toBe(true);
  });

  it('sayfa sayısını toplam sonuçtan da hesaplar (sayfalama gizli olsa bile)', () => {
    const noPager = html.replace(/<ul class="pagination">[\s\S]*?<\/ul>/, '');
    expect(parseEctsElectiveList(load(noPager)).pageCount).toBe(2);
  });
});
