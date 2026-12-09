import type { WeekMask } from './masks.ts';
import { dayHoursMask, SOFT_PENALTY, violatesLunch, type Preferences } from './solve.ts';
import { FIRST_HOUR } from '../data/schema.ts';

const LUNCH_HOUR_BITS = [12 - FIRST_HOUR, 13 - FIRST_HOUR];

/** Kampüse gelinen her gün için puan; "kampüse daha az gün" seçiliyse ağır basar. */
export const dayWeight = (prefs: Pick<Preferences, 'fewerDays' | 'weights'>) =>
  (prefs.fewerDays ? 8 : 2) * DAY_MULT[prefs.weights?.days ?? 1]!;

/** K-011: önem kademeleri (0 az, 1 normal, 2 çok). Normal kademe eski puanı aynen verir. */
const GAP_MULT = [1, 3, 6];
const DAY_MULT = [0.5, 1, 2];
const EARLY_PENALTY = [0, 0, 4];
const EARLY_BIT = 1; // 09:00

/** Küçük = iyi. Boşluk saati × 3 (minimizeGaps ise; öğle arası tercihinde öğle saati hariç) + kampüs günü × 2. Çakışma cezası solve'da eklenir. */
export function scoreSchedule(mask: WeekMask, prefs: Preferences): number {
  let score = 0;
  for (let d = 0; d < 7; d++) {
    const x = mask[d]!;
    if (!x) continue;
    score += dayWeight(prefs);
    if (prefs.minimizeGaps) {
      const first = 31 - Math.clz32(x & -x);
      const last = 31 - Math.clz32(x);
      let filled = 0;
      for (let y = x; y; y &= y - 1) filled++;
      let gaps = last - first + 1 - filled;
      // G-023: öğle arası tercihi açıkken 12:00–14:00 arasındaki boş saat boşluk sayılmaz (yemek arası).
      if (prefs.lunchBreak)
        for (const bit of LUNCH_HOUR_BITS) if (bit > first && bit < last && !(x & (1 << bit))) gaps--;
      score += gaps * GAP_MULT[prefs.weights?.gaps ?? 1]!;
    }
    if (x & EARLY_BIT) score += EARLY_PENALTY[prefs.weights?.early ?? 1]!;
  }
  return score + softPenalty(mask, prefs);
}

const bits = (x: number) => {
  let n = 0;
  for (let y = x; y; y &= y - 1) n++;
  return n;
};

/** K-046: "mümkünse" tercihlerin ihlal cezası (kesin tercihler zaten elenmiştir). */
export function softPenalty(mask: WeekMask, prefs: Preferences): number {
  const soft = prefs.soft;
  if (!soft) return 0;
  let p = 0;
  if (soft.freeDays) for (const d of prefs.freeDays) if (mask[d]) p += SOFT_PENALTY * 2;
  if (soft.blocked)
    for (const b of prefs.blocked ?? [])
      for (let h = b.from; h <= b.to; h++) if (mask[b.day]! & (1 << (h - FIRST_HOUR))) p += SOFT_PENALTY;
  if (soft.lunch && prefs.lunchBreak && violatesLunch(mask)) p += SOFT_PENALTY;
  if (soft.hours) {
    const early = prefs.earliestHour === null ? 0 : (1 << Math.max(0, prefs.earliestHour - FIRST_HOUR)) - 1;
    const late =
      prefs.latestHour === null ? 0 : ~((1 << Math.max(0, prefs.latestHour - FIRST_HOUR)) - 1) & 0x3fff;
    for (let d = 0; d < 7; d++) p += SOFT_PENALTY * bits(mask[d]! & (early | late));
    for (const dh of prefs.dayHours ?? []) p += SOFT_PENALTY * bits(mask[dh.day]! & dayHoursMask(dh));
  }
  return p;
}
