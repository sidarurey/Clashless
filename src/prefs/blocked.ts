import type { BlockedTime } from '../solver/solve.ts';

/** Aynı gün çakışan ya da birbirini kapsayan meşgul saatleri birleştirir; tekrarları atar. Sıra: gün, saat. */
export function normalizeBlocked(list: BlockedTime[]): BlockedTime[] {
  const sorted = [...list].sort((a, b) => a.day - b.day || a.from - b.from || a.to - b.to);
  const out: BlockedTime[] = [];
  for (const b of sorted) {
    const last = out[out.length - 1];
    if (last && last.day === b.day && b.from <= last.to) {
      last.to = Math.max(last.to, b.to);
      if (!last.label && b.label) last.label = b.label;
    } else out.push({ ...b });
  }
  return out;
}

/** Bu saat aralığı zaten (tamamen) meşgul mü? */
export const isCovered = (list: BlockedTime[], b: BlockedTime): boolean =>
  list.some((x) => x.day === b.day && x.from <= b.from && x.to >= b.to);
