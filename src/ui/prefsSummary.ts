import { DEFAULT_PREFS, isNormalWeights } from '../solver/solve.ts';
import type { Preferences } from '../solver/solve.ts';
import { DAY_NAMES } from './format.ts';

/** Saatin okunuşuna göre ayrılma eki: 10:00'dan, 11:00'den, 13:00'ten. */
export const ABLATIVE: Record<number, string> = {
  10: 'dan',
  11: 'den',
  12: 'den',
  13: 'ten',
  14: 'ten',
  15: 'ten',
  16: 'dan',
  17: 'den',
  18: 'den',
  19: 'dan',
};

/** Kapalı paneldeki kısa özet: "Cuma boş · 10:00'dan önce yok · öğle arası". */
export function prefsSummary(p: Preferences): string {
  const parts: string[] = [];
  if (p.freeDays.length) parts.push(`${p.freeDays.map((d) => DAY_NAMES[d]).join(', ')} boş`);
  if (p.earliestHour !== null)
    parts.push(`${p.earliestHour}:00'${ABLATIVE[p.earliestHour] ?? 'den'} önce yok`);
  if (p.minimizeGaps) parts.push('boşlukları azalt');
  if (p.latestHour !== null) parts.push(`${p.latestHour}:00'${ABLATIVE[p.latestHour] ?? 'den'} sonra yok`);
  if (p.lunchBreak) parts.push('öğle arası');
  if (p.fewerDays) parts.push('az gün');
  if (p.anyFreeDay) parts.push('bir gün boş');
  if (p.maxDailyHours) parts.push(`günde en çok ${p.maxDailyHours} saat`);
  if (p.maxConsecutive) parts.push(`arka arkaya en çok ${p.maxConsecutive} saat`);
  if (p.campusBuffer) parts.push('kampüs geçişinde mola');
  if (!isNormalWeights(p.weights)) parts.push('kişisel önem ayarı');
  if (Object.values(p.soft ?? {}).some(Boolean)) parts.push('bazı tercihler mümkünse');
  if ((p.dayHours ?? []).some((d) => d.from !== null || d.to !== null)) parts.push('gün gün saat aralığı');
  if (p.blocked.length) parts.push(`${p.blocked.length} meşgul saat`);
  if (p.maxConflictHours > 0) parts.push(`en çok ${p.maxConflictHours} saat çakışma`);
  return parts.join(' · ') || 'seçili tercih yok';
}

/** G-101: varsayılandan farklı tercih sayısı */
export const changedPrefCount = (p: Preferences) =>
  Number(Boolean(p.anyFreeDay)) +
  Number(Boolean(p.maxDailyHours)) +
  Number(Boolean(p.maxConsecutive)) +
  Number(Boolean(p.campusBuffer)) +
  Number(!isNormalWeights(p.weights)) +
  Number(Object.values(p.soft ?? {}).some(Boolean)) +
  Number((p.dayHours ?? []).some((d) => d.from !== null || d.to !== null)) +
  (Object.keys(DEFAULT_PREFS) as (keyof typeof DEFAULT_PREFS)[]).filter(
    (k) => JSON.stringify(p[k]) !== JSON.stringify(DEFAULT_PREFS[k]),
  ).length;
