import { buildOptions } from '../solver/options.ts';
import { CMPE351 } from '../test-data/courses.ts';
import { gridLayout, pngGeometry } from './png.ts';

describe('gridLayout', () => {
  const opt = buildOptions(CMPE351).find((o) => o.sectionIds[0] === 'CMPE 351.02')!;
  const L = gridLayout([opt], [CMPE351], []);

  it('Pzt–Cum sütunları ve 09:00–17:00 satırları', () => {
    expect(L.days).toEqual([0, 1, 2, 3, 4]);
    expect(L.hours[0]).toBe(9);
    expect(L.hours[L.hours.length - 1]).toBe(17);
  });

  it('bloğu doğru gün/saat hücresine ve birleşik yüksekliğe koyar', () => {
    const b = L.blocks.find((x) => x.label === 'CMPE 351.02')!;
    expect(b).toMatchObject({ col: 4, row: 0, rows: 3, sub: 'S-E1 305', conflict: false });
  });

  it('çakışan hücreyi işaretler', () => {
    const L2 = gridLayout([opt], [CMPE351], [{ day: 4, hour: 10, courses: ['A', 'B'] }]);
    expect(L2.blocks.find((x) => x.label === 'CMPE 351.02')!.conflict).toBe(true);
  });
});

describe('pngGeometry: hikâye formatı (telefon)', () => {
  it('1080×1920, tablo alana sığar, yazı büyür', () => {
    const layout = {
      days: [0, 1, 2, 3, 4] as const,
      hours: Array.from({ length: 9 }, (_, i) => 9 + i),
      blocks: [],
    };
    const g = pngGeometry({ ...layout, days: [...layout.days] }, 'hikaye');
    expect([g.W, g.H]).toEqual([1080, 1920]);
    expect(g.left + g.colW * 5).toBeLessThanOrEqual(1080);
    expect(g.top + g.rowH * 9).toBeLessThanOrEqual(1920);
    expect(g.f).toBeGreaterThanOrEqual(1.4);
  });
  it('geniş format eski ölçülerde kalır', () => {
    const g = pngGeometry({ days: [0, 1, 2, 3, 4], hours: [9, 10], blocks: [] });
    expect([g.colW, g.rowH, g.f]).toEqual([180, 44, 1]);
  });
});

describe('PNG lejantı ve özet (G-108, G-109)', () => {
  it('lejant her ders için kod ve ad; özet ders, gün ve çakışma sayısı', async () => {
    const { CMPE351 } = await import('../test-data/courses.ts');
    const { buildOptions } = await import('../solver/options.ts');
    const c = { ...CMPE351, name: 'Veritabanı Sistemleri' };
    const L = gridLayout([buildOptions(c)[0]!], [c], []);
    expect(L.legend).toEqual([expect.objectContaining({ code: 'CMPE 351', name: 'Veritabanı Sistemleri' })]);
    expect(L.summary).toMatch(/^1 ders · \d gün · çakışma yok$/);
    const g0 = pngGeometry({ ...L, legend: [] });
    expect(pngGeometry(L).H - g0.H).toBe(18);
  });
});
