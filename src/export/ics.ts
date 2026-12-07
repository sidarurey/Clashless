import type { Course } from '../data/schema.ts';
import type { CourseOption } from '../solver/options.ts';

export interface TermDates {
  /** "2027-01-25" — dönemin ilk günü */
  start: string;
  /** "2027-04-22" — derslerin son günü */
  end: string;
  /** Ders yapılmayan günler ("2027-03-10"); bu günlerdeki tekrarlar atlanır (EXDATE). */
  holidays?: string[];
  /** Takvim uygulamasında görünen ad */
  calName?: string;
}

/** İstanbul 2016'dan beri sürekli UTC+3 (yaz saati yok). */
const IST_OFFSET_H = 3;
const pad = (n: number) => String(n).padStart(2, '0');
const esc = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

function utcStamp(y: number, m: number, d: number, h: number, min: number): string {
  const t = new Date(Date.UTC(y, m - 1, d, h - IST_OFFSET_H, min));
  return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}T${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}00Z`;
}

/** Dönem başından sonraki ilk `day` (0 = Pazartesi) günü. */
function firstDate(start: string, day: number): [number, number, number] {
  const [y, m, d] = start.split('-').map(Number) as [number, number, number];
  const t = new Date(Date.UTC(y, m - 1, d));
  const weekday = (t.getUTCDay() + 6) % 7; // 0 = Pazartesi
  t.setUTCDate(t.getUTCDate() + ((day - weekday + 7) % 7));
  return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()];
}

/** Gösterilen programı haftalık tekrarlayan takvim etkinliklerine çevirir (RFC 5545). */
export function scheduleToIcs(
  options: CourseOption[],
  courses: Course[],
  dates: TermDates,
  stamp: string,
): string {
  const sectionById = new Map(courses.flatMap((c) => c.sections.map((s) => [s.id, { s, c }] as const)));
  const [ey, em, ed] = dates.end.split('-').map(Number) as [number, number, number];
  const until = utcStamp(ey, em, ed, 23, 59).replace(/00Z$/, '59Z');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Clashless//TR', 'CALSCALE:GREGORIAN'];
  if (dates.calName) lines.push(`X-WR-CALNAME:${esc(dates.calName)}`);
  // Tatiller: dönem içinde kalanlar, haftanın günüyle (0 = Pazartesi)
  const holidays = (dates.holidays ?? [])
    .filter((h) => h >= dates.start && h <= dates.end)
    .map((h) => {
      const [y, m, d] = h.split('-').map(Number) as [number, number, number];
      return { y, m, d, day: (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7 };
    });
  for (const o of options)
    for (const id of o.sectionIds) {
      const hit = sectionById.get(id);
      if (!hit) continue;
      let n = 0;
      for (const session of hit.s.sessions) {
        // Ardışık saatleri bloklara ayır: 9,10,13 → [9–10], [13]
        const blocks: [number, number][] = [];
        for (const h of [...session.hours].sort((a, b) => a - b)) {
          const last = blocks[blocks.length - 1];
          if (last && last[1] === h - 1) last[1] = h;
          else blocks.push([h, h]);
        }
        const [y, m, d] = firstDate(dates.start, session.day);
        for (const [from, to] of blocks) {
          lines.push(
            'BEGIN:VEVENT',
            // encodeURIComponent: "TÜRK 101" ile "TRK 101" aynı kimliği almasın
            `UID:${encodeURIComponent(id)}-${n++}-${dates.start}@clashless`,
            `DTSTAMP:${stamp}`,
            `DTSTART:${utcStamp(y, m, d, from, 0)}`,
            `DTEND:${utcStamp(y, m, d, to + 1, 0)}`,
            `RRULE:FREQ=WEEKLY;UNTIL=${until}`,
            ...holidays
              .filter((h) => h.day === session.day)
              .map((h) => `EXDATE:${utcStamp(h.y, h.m, h.d, from, 0)}`),
            `SUMMARY:${esc(id)}`,
            `DESCRIPTION:${esc(hit.c.name)}`,
            ...(session.room ? [`LOCATION:${esc(session.room)}`] : []),
            'END:VEVENT',
          );
        }
      }
    }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** RFC 5545: 75 bayttan uzun satırı böl; devam satırı bir boşlukla başlar. UTF-8 karakterleri bölünmez. */
function fold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let cur = '';
  let limit = 75;
  for (const ch of line) {
    if (enc.encode(cur + ch).length > limit) {
      parts.push(cur);
      cur = ' ';
      limit = 75;
    }
    cur += ch;
  }
  parts.push(cur);
  return parts.join('\r\n');
}

/**
 * G-010: "Kayıt gününü takvimime ekle" — tek etkinlik, 30 dk önce alarm.
 * Açılış saati yoksa tüm gün etkinliği (alarm o günün 09:00'undan 30 dk önce).
 */
export function registrationReminderIcs(
  reg: { start: string; end: string; startTime?: string },
  termLabel: string,
): string {
  const [y, m, d] = reg.start.split('-').map(Number) as [number, number, number];
  const [h, min] = (reg.startTime ?? '09:00').split(':').map(Number) as [number, number];
  const ymd = reg.start.replace(/-/g, '');
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  const ymdNext = `${next.getUTCFullYear()}${pad(next.getUTCMonth() + 1)}${pad(next.getUTCDate())}`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Clashless//TR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:kayit-${ymd}@clashless`,
    `DTSTAMP:${utcStamp(y, m, d, 0, 0)}`,
    ...(reg.startTime
      ? [`DTSTART:${utcStamp(y, m, d, h, min)}`, `DTEND:${utcStamp(y, m, d, h + 1, min)}`]
      : [`DTSTART;VALUE=DATE:${ymd}`, `DTEND;VALUE=DATE:${ymdNext}`]),
    `SUMMARY:${esc(`Ders kaydı başlıyor (${termLabel})`)}`,
    `DESCRIPTION:${esc(`Kayıt ${reg.start} – ${reg.end}. Clashless'ta Kayıt günü modunu aç.`)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc('Ders kaydı 30 dakika sonra başlıyor')}`,
    reg.startTime ? 'TRIGGER:-PT30M' : 'TRIGGER:PT8H30M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}
