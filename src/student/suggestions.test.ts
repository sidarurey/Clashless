import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Term } from '../data/schema.ts';
import { course, sec } from '../test-data/courses.ts';
import { parseCurriculum } from './parseCurriculum.ts';
import { buildStatus } from './status.ts';
import { buildSuggestions } from './suggestions.ts';

const status = buildStatus(
  parseCurriculum(readFileSync(resolve(process.cwd(), 'src/student/fixtures/mufredat-ornek.txt'), 'utf8')),
);
const c = (code: string) => course(code, [sec(code, '01', [[0, [9]]])]);
const term: Term = {
  id: '2026-2',
  label: 'Bahar',
  updatedAt: '2026-12-04',
  courses: [
    'MATH 101',
    'MATH 102',
    'PHYS 101',
    'CMPE 100',
    'CMPE 101',
    'CMPE 302',
    'CMPE 305',
    'CMPE 343',
    'EEEN 204',
    'TÜRK 101',
    'CMPE 411',
  ].map(c),
  electiveLists: [{ name: 'CMPE Bölüm Listesi', codes: ['CMPE 305', 'CMPE 343', 'MATH 101', 'CMPE 999'] }],
};

describe('buildSuggestions', () => {
  const s = buildSuggestions(status, term);

  it('kalınan ve açılan dersi otomatik zorunlu önerir', () => {
    expect(s.autoRequired).toEqual(['MATH 102']);
  });

  it('alınması gerekip bu dönem açılmayan zorunluları ayrı listeler (G-067)', () => {
    for (const code of s.notOffered) expect(term.courses.map((x) => x.code)).not.toContain(code);
    const fewer = buildSuggestions(status, {
      ...term,
      courses: term.courses.filter((x) => x.code !== 'CMPE 302' && x.code !== 'MATH 102'),
    });
    expect(fewer.notOffered).toEqual(expect.arrayContaining(['CMPE 302', 'MATH 102']));
    expect(fewer.curriculum).not.toContain('CMPE 302');
    expect(fewer.autoRequired).not.toContain('MATH 102');
  });

  it('C ve üstüyle geçilen dersi hiçbir listede göstermez', () => {
    const all = [...s.autoRequired, ...s.curriculum, ...s.electiveSlots.flatMap((e) => e.options)];
    expect(all).not.toContain('MATH 101');
  });

  it('son notlu dönemden bir sonraki döneme kadar alınmamış zorunlu dersleri önerir', () => {
    expect(s.curriculum).toEqual(['CMPE 302']);
    const earlier = buildSuggestions({ ...status, lastOrdinal: 2 }, term);
    expect(earlier.curriculum).toEqual([]);
  });

  it('boş seçmeli kalemlerine listedeki açılan dersleri koyar', () => {
    const slot = s.electiveSlots.find((e) => e.slot === 'CMPE Bölüm Listesi')!;
    expect(slot).toEqual({
      slot: 'CMPE Bölüm Listesi',
      credits: 5,
      known: true,
      options: ['CMPE 305', 'CMPE 343'],
    });
  });

  it('"Tüm Seçmeli Dersler Listesi" için müfredat dışındaki açılan dersler', () => {
    const slot = s.electiveSlots.find((e) => e.slot === 'Tüm Seçmeli Dersler Listesi')!;
    expect(slot.options).toEqual(['CMPE 305', 'CMPE 343', 'EEEN 204', 'TÜRK 101']);
  });

  it('dersleri henüz eklenmemiş listeyi bilinmiyor diye işaretler', () => {
    const noLists = buildSuggestions(status, { ...term, electiveLists: [] });
    expect(noLists.electiveSlots.find((e) => e.slot === 'CMPE Bölüm Listesi')).toMatchObject({
      known: false,
      options: [],
    });
  });
});
