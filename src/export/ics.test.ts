import { buildOptions } from '../solver/options.ts';
import { CMPE351 } from '../test-data/courses.ts';
import { scheduleToIcs } from './ics.ts';

const opt = buildOptions(CMPE351).find((o) => o.sectionIds.join('+') === 'CMPE 351.02+CMPE 351.02/0201')!;
const ics = scheduleToIcs([opt], [CMPE351], { start: '2027-01-25', end: '2027-04-22' }, '20261204T120000Z');

describe('scheduleToIcs', () => {
  it('geçerli VCALENDAR iskeleti, CRLF satır sonları', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
    expect(ics).not.toMatch(/[^\r]\n/);
  });

  it('her oturum için haftalık tekrar eden bir etkinlik', () => {
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain('RRULE:FREQ=WEEKLY;UNTIL=20270422T205959Z');
  });

  it('ilk ders günü dönem başından sonraki doğru gün; İstanbul saati UTC+3', () => {
    // Teori: Cuma 09:00–12:00 → dönem 25 Ocak 2027 Pazartesi; ilk Cuma 29 Ocak. 09:00 İstanbul = 06:00Z
    expect(ics).toContain('DTSTART:20270129T060000Z');
    expect(ics).toContain('DTEND:20270129T090000Z');
    // Lab: Çarşamba 11:00–13:00 → 27 Ocak; 08:00Z–10:00Z
    expect(ics).toContain('DTSTART:20270127T080000Z');
  });

  it('başlık ve konum', () => {
    expect(ics).toContain('SUMMARY:CMPE 351.02');
    expect(ics).toContain('LOCATION:S-E1 305');
  });

  it('özel karakterleri kaçırır', () => {
    const c = { ...CMPE351, name: 'A, B; C' };
    const out = scheduleToIcs([opt], [c], { start: '2027-01-25', end: '2027-04-22' }, '20261204T120000Z');
    expect(out).toContain('DESCRIPTION:A\\, B\\; C');
  });
});

describe('scheduleToIcs — ardışık olmayan saatler', () => {
  it('aynı gündeki ayrık blokları ayrı etkinlik yapar', () => {
    const c = {
      ...CMPE351,
      sections: [
        {
          id: 'X 1.01',
          code: '01',
          parent: null,
          online: false,
          sessions: [{ day: 0 as const, hours: [9, 13], room: 'R', instructors: [] }],
        },
      ],
    };
    const o = {
      courseCode: c.code,
      sectionIds: ['X 1.01'],
      mask: new Uint16Array(7),
      crossLab: false,
      parts: [],
    };
    const out = scheduleToIcs([o], [c], { start: '2027-01-25', end: '2027-04-22' }, '20261204T120000Z');
    expect(out.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(out).toContain('DTEND:20270125T070000Z');
    expect(out).toContain('DTSTART:20270125T100000Z');
  });
});

describe('scheduleToIcs — satır katlama (RFC 5545)', () => {
  it('75 bayttan uzun satırları böler, katlanmış satır boşlukla başlar', () => {
    const c = {
      ...CMPE351,
      name: 'Çok uzun Türkçe ders adı: İleri Düzey Veritabanı Sistemleri ve Dağıtık Sorgu İşleme Teknikleri',
    };
    const out = scheduleToIcs([opt], [c], { start: '2027-01-25', end: '2027-04-22' }, '20261204T120000Z');
    const enc = new TextEncoder();
    for (const line of out.split('\r\n')) expect(enc.encode(line).length).toBeLessThanOrEqual(75);
    expect(out.replace(/\r\n /g, '')).toContain(`DESCRIPTION:${c.name.replace(':', ':')}`);
  });
});
