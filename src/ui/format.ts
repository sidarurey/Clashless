import type { Day, Session } from '../data/schema.ts';

export const DAY_NAMES = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'] as const;
export const DAY_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'] as const;

const pad = (n: number) => String(n).padStart(2, '0');
export const hourLabel = (h: number) => `${pad(h)}:00`;

/** Saatin okunuşuna göre bulunma eki: 10:00'da, 11:00'de, 14:00'te. */
const LOCATIVE: Record<number, string> = {
  9: 'da',
  10: 'da',
  11: 'de',
  12: 'de',
  13: 'te',
  14: 'te',
  15: 'te',
  16: 'da',
  17: 'de',
  18: 'de',
  19: 'da',
  20: 'de',
  21: 'de',
  22: 'de',
};
export const hourWithSuffix = (h: number) => `${hourLabel(h)}'${LOCATIVE[h] ?? 'de'}`;

/** "Salı 14:00–16:50"; ardışık olmayan saatler ayrı aralık olur. */
export function sessionLabel(s: Session): string {
  const ranges: [number, number][] = [];
  for (const h of [...s.hours].sort((a, b) => a - b)) {
    const last = ranges[ranges.length - 1];
    if (last && last[1] === h - 1) last[1] = h;
    else ranges.push([h, h]);
  }
  return ranges.map(([a, b]) => `${DAY_NAMES[s.day]} ${hourLabel(a)}–${pad(b)}:50`).join(', ');
}

export function slotsSentence(slots: { day: Day; hour: number }[]): string {
  return slots
    .map(
      (s, i) => `${DAY_NAMES[s.day]} ${i === slots.length - 1 ? hourWithSuffix(s.hour) : hourLabel(s.hour)}`,
    )
    .join(', ');
}

/** Türkçe duyarlı, boşluk ve noktalama yok sayan arama anahtarı. */
export const searchKey = (s: string) => s.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]/gu, '');

const PALETTE = 8;
/** Ders koduna göre kararlı renk indeksi (0–7). */
export function colorIndex(code: string): number {
  let h = 0;
  for (const ch of code) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % PALETTE;
}
