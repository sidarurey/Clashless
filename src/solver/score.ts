import type { WeekMask } from './masks.ts';
import type { Preferences } from './solve.ts';

/** Kampüse gelinen her gün için puan; "kampüse daha az gün" seçiliyse ağır basar. */
export const dayWeight = (prefs: Pick<Preferences, 'fewerDays'>) => (prefs.fewerDays ? 8 : 2);

/** Küçük = iyi. Boşluk saati × 3 (minimizeGaps ise) + kampüs günü × 2. Çakışma cezası solve'da eklenir. */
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
      score += (last - first + 1 - filled) * 3;
    }
  }
  return score;
}
