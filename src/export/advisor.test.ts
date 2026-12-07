import { buildOptions } from '../solver/options.ts';
import { CMPE351 } from '../test-data/courses.ts';
import { advisorText } from './advisor.ts';

const named = { ...CMPE351, name: 'Veritabanı Sistemleri' };
const opt = buildOptions(named).find((o) => o.sectionIds.join('+') === 'CMPE 351.02+CMPE 351.02/0201')!;

describe('advisorText', () => {
  it('dersleri, section saatlerini ve uyarıyı düz metin olarak yazar', () => {
    const t = advisorText(
      { options: [opt], droppedCourses: [], conflictSlots: [], score: 0 },
      [named],
      '2026-2027 Bahar',
    );
    expect(t).toBe(
      [
        'Ders programı planım (2026-2027 Bahar)',
        '',
        'CMPE 351 Veritabanı Sistemleri',
        '  02: Cuma 09:00–12:00 (S-E1 305)',
        '  02/0201: Çarşamba 11:00–13:00 (S-E3 306)',
        '',
        "Çakışma yok. Clashless ile hazırlandı; saatler SIS'ten doğrulanmalıdır.",
      ].join('\n'),
    );
  });

  it('çakışmaları ve bırakılan dersleri belirtir', () => {
    const t = advisorText(
      {
        options: [opt],
        droppedCourses: ['CMPE 411'],
        conflictSlots: [{ day: 1, hour: 10, courses: ['CMPE 331', 'EEEN 103'] }],
        score: 0,
      },
      [named],
      'Bahar',
    );
    expect(t).toContain('Çakışmalar (onayınız gerekir): Salı 10:00 — CMPE 331, EEEN 103');
    expect(t).toContain('Sığmadığı için çıkarılan: CMPE 411');
  });
});

describe('danışman metni: AKTS ve ön koşul (G-193)', () => {
  it('toplam AKTS ve uyarı satırları', async () => {
    const { CMPE351 } = await import('../test-data/courses.ts');
    const { buildOptions } = await import('../solver/options.ts');
    const c = { ...CMPE351, ects: 6 };
    const s = { options: [buildOptions(c)[0]!], droppedCourses: [], conflictSlots: [], score: 0 };
    const text = advisorText(s, [c], 'Bahar', (code) =>
      code === 'CMPE 351' ? 'Ön koşul CMPE 250 ders durumunda görünmüyor' : null,
    );
    expect(text).toContain('Toplam: 6 AKTS');
    expect(text).toContain('CMPE 351: Ön koşul CMPE 250 ders durumunda görünmüyor');
    expect(advisorText(s, [c], 'Bahar')).not.toContain('Ön koşul');
  });
});
