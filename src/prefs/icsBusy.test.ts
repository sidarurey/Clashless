// Takvimden meşgul saat: .ics dosyası cihazda okunur; yalnız haftalık tekrarlanan etkinlikler meşgul saat olur.
import { busyFromIcs } from './icsBusy.ts';

const cal = (...events: string[]) =>
  ['BEGIN:VCALENDAR', 'VERSION:2.0', ...events, 'END:VCALENDAR'].join('\r\n');
const ev = (lines: string[]) => ['BEGIN:VEVENT', ...lines, 'END:VEVENT'].join('\r\n');

describe('busyFromIcs', () => {
  it('haftalık etkinliği gün ve saat bloğuna çevirir (İstanbul saati)', () => {
    const text = cal(
      ev([
        'SUMMARY:Part-time iş',
        'DTSTART;TZID=Europe/Istanbul:20270126T130000', // Salı
        'DTEND;TZID=Europe/Istanbul:20270126T150000',
        'RRULE:FREQ=WEEKLY;COUNT=14',
      ]),
    );
    expect(busyFromIcs(text)).toEqual({ blocks: [{ day: 1, from: 13, to: 14 }], skipped: 0 });
  });

  it('UTC (Z) saatini +3 ile çevirir; BYDAY birden çok günü verir; yarım saat bitişi o saati kapsar', () => {
    const text = cal(
      ev(['DTSTART:20270125T060000Z', 'DTEND:20270125T083000Z', 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE']),
    );
    expect(busyFromIcs(text).blocks).toEqual([
      { day: 0, from: 9, to: 11 },
      { day: 2, from: 9, to: 11 },
    ]);
  });

  it('tekrarlanmayan, tüm gün süren ve ders saatleri dışındaki etkinlikleri atlar; satır katlamasını okur', () => {
    const text = cal(
      ev(['DTSTART:20270127T100000', 'DTEND:20270127T110000']),
      ev(['DTSTART;VALUE=DATE:20270128', 'RRULE:FREQ=WEEKLY']),
      ev(['DTSTART:20270129T060000', 'DTEND:20270129T070000', 'RRULE:FREQ=WEEKLY']),
      ev(['DTSTART:20270129T140000', 'DTEND:20270129T160000', 'RRULE:FREQ=WEE', ' KLY']),
    );
    expect(busyFromIcs(text)).toEqual({ blocks: [{ day: 4, from: 14, to: 15 }], skipped: 3 });
  });

  it('aynı blok iki kez gelmez; bozuk metin boş sonuç verir', () => {
    const e = ev(['DTSTART:20270126T130000', 'DTEND:20270126T140000', 'RRULE:FREQ=WEEKLY']);
    expect(busyFromIcs(cal(e, e)).blocks).toEqual([{ day: 1, from: 13, to: 13 }]);
    expect(busyFromIcs('bozuk')).toEqual({ blocks: [], skipped: 0 });
  });
});
