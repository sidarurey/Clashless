import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseCurriculum } from './parseCurriculum.ts';

const sample = readFileSync(resolve(process.cwd(), 'src/student/fixtures/mufredat-ornek.txt'), 'utf8');

describe('parseCurriculum', () => {
  const rows = parseCurriculum(sample);
  const row = (item: string) => rows.find((r) => r.item === item)!;

  it('menü metinlerini yok sayıp tüm müfredat satırlarını okur', () => {
    expect(rows).toHaveLength(11);
  });

  it('dönem başlıklarını ve alttan ders notunu okur', () => {
    expect(row('EEEN 103')).toEqual({
      year: 1,
      semester: 'GÜZ',
      item: 'EEEN 103',
      isElectiveSlot: false,
      credits: 6,
      lastTerm: '2026/Güz',
      takenCode: 'EEEN 103',
      grade: 'IP',
      note: '[2025/1 EEEN 103(F)]',
    });
  });

  it('seçmeli boşluklarını ve içine alınan dersi okur', () => {
    expect(row('CMPE Fakülte Listesi')).toMatchObject({
      year: 1,
      semester: 'BAHAR',
      isElectiveSlot: true,
      takenCode: 'CMPE 411',
      grade: 'IP',
    });
    expect(row('Tüm Seçmeli Dersler Listesi')).toMatchObject({
      isElectiveSlot: true,
      takenCode: null,
      grade: null,
      credits: 6,
    });
  });

  it('alınmamış dersi ve "Uygun değil" notunu okur', () => {
    expect(row('CMPE 302')).toMatchObject({
      year: 2,
      semester: 'BAHAR',
      grade: null,
      lastTerm: null,
      note: 'Uygun değil',
    });
  });

  it('İngilizce SIS başlıklarını da tanır', () => {
    const en = sample
      .replace(/(\d)\. YIL \/ GÜZ/g, '$1. YEAR / FALL')
      .replace(/(\d)\. YIL \/ BAHAR/g, '$1. YEAR / SPRING');
    expect(parseCurriculum(en).find((r) => r.item === 'CMPE 302')).toMatchObject({
      year: 2,
      semester: 'BAHAR',
    });
  });

  it('boş ya da alakasız metinde boş liste', () => {
    expect(parseCurriculum('')).toEqual([]);
    expect(parseCurriculum('merhaba dünya')).toEqual([]);
  });
});
