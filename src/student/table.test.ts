// Ders durumu tablosu: SIS müfredat satırları dönem, ders, not ve durumla; yalnız tarayıcıda.
import type { CurriculumRow } from './parseCurriculum.ts';
import { statusTableRows } from './table.ts';

const row = (p: Partial<CurriculumRow>): CurriculumRow => ({
  year: 1,
  semester: 'GÜZ',
  item: 'AA 101',
  isElectiveSlot: false,
  credits: 6,
  lastTerm: null,
  takenCode: null,
  grade: null,
  note: '',
  ...p,
});

describe('statusTableRows', () => {
  it('dönem, ders, not ve durumu satır satır verir', () => {
    expect(
      statusTableRows([
        row({ item: 'AA 101', grade: 'B', lastTerm: '2025/Güz' }),
        row({ item: 'AA 102', grade: 'D', lastTerm: '2025/Güz' }),
        row({ item: 'AA 103', grade: 'F', lastTerm: '2025/Güz' }),
        row({ year: 1, semester: 'BAHAR', item: 'AA 104', grade: 'IP' }),
        row({ year: 2, semester: 'GÜZ', item: 'AA 201' }),
      ]),
    ).toEqual([
      { term: '1. yıl Güz', course: 'AA 101', grade: 'B', state: 'Geçti' },
      { term: '1. yıl Güz', course: 'AA 102', grade: 'D', state: 'Geçti (tekrar alınabilir)' },
      { term: '1. yıl Güz', course: 'AA 103', grade: 'F', state: 'Alttan' },
      { term: '1. yıl Bahar', course: 'AA 104', grade: 'IP', state: 'Sürüyor' },
      { term: '2. yıl Güz', course: 'AA 201', grade: '', state: 'Alınmadı' },
    ]);
  });

  it('seçmeli kalemde alınan dersi gösterir; boş seçmeli "Seçmeli boşluk"', () => {
    expect(
      statusTableRows([
        row({ item: 'Fakülte Listesi', isElectiveSlot: true, takenCode: 'BB 210', grade: 'A' }),
        row({ item: 'Fakülte Listesi', isElectiveSlot: true }),
      ]),
    ).toEqual([
      { term: '1. yıl Güz', course: 'Fakülte Listesi → BB 210', grade: 'A', state: 'Geçti' },
      { term: '1. yıl Güz', course: 'Fakülte Listesi', grade: '', state: 'Seçmeli boşluk' },
    ]);
  });
});
