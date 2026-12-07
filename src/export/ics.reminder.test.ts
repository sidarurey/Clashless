import { describe, expect, it } from 'vitest';
import { registrationReminderIcs } from './ics.ts';

describe('kayıt hatırlatıcısı (G-010)', () => {
  it('açılış saatli: tek etkinlik, İstanbul saatiyle DTSTART, 30 dk önce alarm', () => {
    const ics = registrationReminderIcs(
      { start: '2027-01-18', end: '2027-01-22', startTime: '10:00' },
      'Bahar',
    );
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(ics).toContain('DTSTART:20270118T070000Z');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics).toContain('TRIGGER:-PT30M');
    expect(ics).toContain('SUMMARY:Ders kaydı başlıyor (Bahar)');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('saatsiz: tüm gün etkinliği, alarm 08:30', () => {
    const ics = registrationReminderIcs({ start: '2027-01-18', end: '2027-01-22' }, 'Bahar');
    expect(ics).toContain('DTSTART;VALUE=DATE:20270118');
    expect(ics).toContain('DTEND;VALUE=DATE:20270119');
    expect(ics).toContain('TRIGGER:PT8H30M');
  });
});
