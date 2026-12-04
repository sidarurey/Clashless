import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEctsDetail } from './parseEctsDetail.ts';

const load = (html: string) => new DOMParser().parseFromString(html, 'text/html');
const real = readFileSync(resolve(process.cwd(), 'tests/fixtures/ects-cmpe351-detail-2026-1.html'), 'utf8');

describe('parseEctsDetail — gerçek CMPE 351 detay sayfası', () => {
  const { code, detail } = parseEctsDetail(load(real));

  it('kod, yıl, AKTS, saatler ve ders yükü', () => {
    expect(code).toBe('CMPE 351');
    expect(detail).toMatchObject({ ects: 6, year: 3, theoryHours: 3, practiceHours: 2, workloadHours: 153 });
  });

  it('değerlendirme kalemleri (Toplam satırı hariç)', () => {
    expect(detail.assessment).toEqual([
      { type: 'Proje', count: 1, percent: 50 },
      { type: 'Ara Sınav', count: 1, percent: 25 },
      { type: 'Dönem Sonu Sınavı', count: 1, percent: 25 },
    ]);
  });

  it('ön koşul kodları "Özel Koşul" satırından', () => {
    expect(detail.prereqCodes).toEqual(['CMPE 101']);
  });

  it('haftalık konular', () => {
    expect(detail.weeklyTopics).toHaveLength(17);
    expect(detail.weeklyTopics[13]).toEqual({ week: 14, topic: 'Normal formlar (2/2)' });
  });

  it('politika metnini saklar', () => {
    expect(detail.policyText).toContain('katılım');
  });
});

describe('parseEctsDetail — eksik bölümler', () => {
  it('değerlendirme ve konu tablosu yoksa boş liste, çökme yok', () => {
    const html = real
      .replace(
        /<table class="table table-striped table-bordered" style="background-color:white">[\s\S]*?<\/table>/,
        '',
      )
      .replace(/<h3>Ders İçeriği<\/h3>\s*<table[\s\S]*?<\/table>/, '');
    const { detail } = parseEctsDetail(load(html));
    expect(detail.assessment).toEqual([]);
    expect(detail.weeklyTopics).toEqual([]);
  });

  it('"veya" ile ayrılmış birden çok ön koşul kodu', () => {
    const { detail } = parseEctsDetail(
      load(real.replace('Özel Koşul : CMPE 101', 'Özel Koşul : MATH 169 veya MATH 101')),
    );
    expect(detail.prereqCodes).toEqual(['MATH 169', 'MATH 101']);
  });

  it('ders başlığı olmayan sayfada açıklayıcı hata', () => {
    expect(() => parseEctsDetail(load('<p>x</p>'))).toThrow('ECTS ders detay sayfası değil');
  });
});
