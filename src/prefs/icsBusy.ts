// Takvim dosyasından (.ics) meşgul saat: yalnız haftalık tekrarlanan etkinlikler alınır (iş, kulüp, antrenman).
// Dosya cihazda okunur; hiçbir yere gönderilmez. Saatler İstanbul saatiyle; UTC (Z) olanlar +3 çevrilir.
import { FIRST_HOUR, LAST_HOUR, type Day } from '../data/schema.ts';
import type { BlockedTime } from '../solver/solve.ts';

const BYDAY: Record<string, Day> = { MO: 0, TU: 1, WE: 2, TH: 3, FR: 4, SA: 5, SU: 6 };

interface Stamp {
  day: Day;
  hour: number;
  minute: number;
}

/** "20270126T130000", "20270126T130000Z" → İstanbul'daki gün ve saat; tarih yalnızsa (tüm gün) null. */
function stamp(value: string): Stamp | null {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})\d{2}(Z?)$/.exec(value.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, z] = m;
  const date = z
    ? new Date(Date.UTC(+y!, +mo! - 1, +d!, +h! + 3, +mi!))
    : new Date(Date.UTC(+y!, +mo! - 1, +d!, +h!, +mi!));
  return { day: ((date.getUTCDay() + 6) % 7) as Day, hour: date.getUTCHours(), minute: date.getUTCMinutes() };
}

export function busyFromIcs(text: string): { blocks: BlockedTime[]; skipped: number } {
  // Satır katlaması: boşluk ya da sekmeyle başlayan satır öncekinin devamıdır (RFC 5545).
  const lines = text
    .replace(/\r\n[ \t]/g, '')
    .replace(/\n[ \t]/g, '')
    .split(/\r?\n/);
  const blocks: BlockedTime[] = [];
  let skipped = 0;
  let ev: Record<string, string> | null = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') ev = {};
    else if (line === 'END:VEVENT' && ev) {
      const start = ev.DTSTART ? stamp(ev.DTSTART) : null;
      const end = ev.DTEND ? stamp(ev.DTEND) : null;
      const rrule = ev.RRULE ?? '';
      if (!start || !end || !/FREQ=WEEKLY/.test(rrule)) skipped++;
      else {
        const from = Math.max(FIRST_HOUR, start.hour);
        const to = Math.min(LAST_HOUR, end.minute > 0 ? end.hour : end.hour - 1);
        const byday = /BYDAY=([A-Z,]+)/.exec(rrule)?.[1];
        const days = byday ? byday.split(',').flatMap((x) => (x in BYDAY ? [BYDAY[x]!] : [])) : [start.day];
        if (to < from) skipped++;
        else
          for (const day of days)
            if (!blocks.some((b) => b.day === day && b.from === from && b.to === to))
              blocks.push({ day, from, to });
      }
      ev = null;
    } else if (ev) {
      const i = line.indexOf(':');
      if (i > 0) ev[line.slice(0, i).split(';')[0]!.toUpperCase()] = line.slice(i + 1);
    }
  }
  return { blocks, skipped };
}
