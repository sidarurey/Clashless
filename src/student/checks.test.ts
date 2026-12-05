// Kayıt öncesi son kontrol: alttan, sığmayan, seçmeli boşluk, AKTS, ön koşul, çakışma — tek listede ✓/⚠.
import { preRegistrationChecks, type CheckInput } from './checks.ts';

const base: CheckInput = {
  scheduleCodes: ['AA 101', 'BB 102'],
  droppedCodes: [],
  conflictHours: 0,
  retakes: ['AA 101'],
  electiveSlots: [{ slot: 'Fakülte Listesi', options: ['BB 102'] }],
  ects: 30,
  ectsLimit: 35,
  prereqMissing: [],
};

describe('preRegistrationChecks', () => {
  it('her şey yolundaysa hepsi ✓', () => {
    expect(preRegistrationChecks(base)).toEqual([
      { ok: true, text: 'Alttan dersler programda (1)' },
      { ok: true, text: 'Sepetteki bütün dersler programda' },
      { ok: true, text: 'Seçmeli boşlukların dolu (1)' },
      { ok: true, text: 'AKTS: 30 / 35' },
      { ok: true, text: 'Bilinen ön koşullar tamam' },
      { ok: true, text: 'Çakışma yok' },
    ]);
  });

  it('sorunları adıyla ⚠ yazar', () => {
    expect(
      preRegistrationChecks({
        ...base,
        scheduleCodes: ['BB 102'],
        droppedCodes: ['CC 103'],
        conflictHours: 2,
        electiveSlots: [
          { slot: 'Fakülte Listesi', options: ['BB 102'] },
          { slot: 'Serbest Seçmeli', options: ['DD 104'] },
        ],
        ects: 40,
        prereqMissing: ['BB 102'],
      }),
    ).toEqual([
      { ok: false, text: 'Alttan ders programda yok: AA 101' },
      { ok: false, text: 'Programa sığmayan: CC 103' },
      { ok: false, text: 'Dolmayan seçmeli boşluk: Serbest Seçmeli' },
      { ok: false, text: 'AKTS sınırı aşılıyor: 40 / 35' },
      { ok: false, text: 'Ön koşul eksik: BB 102' },
      { ok: false, text: '2 saat çakışma var: SIS onay isteyebilir' },
    ]);
  });

  it('ders durumu yoksa alttan ve seçmeli satırı çıkmaz; AKTS sınırı girilmemişse toplamı yazar', () => {
    expect(
      preRegistrationChecks({ ...base, retakes: [], electiveSlots: null, ectsLimit: null }).map(
        (c) => c.text,
      ),
    ).toEqual([
      'Sepetteki bütün dersler programda',
      'AKTS: 30 (sınır girilmedi)',
      'Bilinen ön koşullar tamam',
      'Çakışma yok',
    ]);
  });

  it('AKTS verisi yokken (toplam 0) AKTS satırı çıkmaz', () => {
    expect(
      preRegistrationChecks({ ...base, ects: 0, ectsLimit: null }).some((c) => c.text.startsWith('AKTS')),
    ).toBe(false);
  });
});
