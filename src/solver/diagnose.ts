import type { Day } from '../data/schema.ts';
import { overlapCount, overlapSlots } from './masks.ts';
import { allowedOptions, solve, type SolveRequest } from './solve.ts';

export interface Diagnosis {
  /** Her seçenek kombinasyonunda çakışan ders çiftleri (en az çakışan kombinasyonun saatleriyle). */
  blockingPairs: { a: string; b: string; slots: { day: Day; hour: number }[] }[];
  /** İsteğe bağlı bir dersi bırakınca kaç program çıktığı; azalan sırada. */
  dropSuggestions: { courseCode: string; resultingCount: number; required: boolean }[];
  /** Tercihler/sabitlemeler yüzünden hiç seçeneği kalmayan dersler. */
  unplaceable: string[];
}

const SUGGESTION_LIMIT = 50;

export function diagnose(req: SolveRequest): Diagnosis {
  const byCode = new Map(req.courses.map((c) => [c.code, c]));
  const items = req.cart.flatMap((item) => {
    const course = byCode.get(item.courseCode);
    return course ? [{ item, options: allowedOptions(course, item, req.prefs) }] : [];
  });

  const unplaceable = items.filter((x) => x.options.length === 0).map((x) => x.item.courseCode);

  const blockingPairs: Diagnosis['blockingPairs'] = [];
  for (let i = 0; i < items.length; i++)
    for (let j = i + 1; j < items.length; j++) {
      const A = items[i]!;
      const B = items[j]!;
      if (!A.options.length || !B.options.length) continue;
      let best: { count: number; slots: { day: Day; hour: number }[] } | null = null;
      for (const oa of A.options)
        for (const ob of B.options) {
          const count = overlapCount(oa.mask, ob.mask);
          if (!best || count < best.count) best = { count, slots: overlapSlots(oa.mask, ob.mask) };
        }
      if (best && best.count > 0) {
        const [a, b] = [A.item.courseCode, B.item.courseCode].sort((x, y) => x.localeCompare(y, 'tr'));
        blockingPairs.push({ a: a!, b: b!, slots: best.slots });
      }
    }

  // Tüm dersler (zorunlular dahil) için: bu ders bırakılırsa, kalanların hepsiyle kaç program çıkar?
  // solve isteğe bağlı dersleri zaten bırakmayı denediği için yalnız isteğe bağlılar sonuç vermez.
  const dropSuggestions = items
    .map((x) => {
      const cart = req.cart
        .filter((c) => c.courseCode !== x.item.courseCode)
        .map((c) => ({ ...c, required: true }));
      const r = solve({ ...req, cart, limit: SUGGESTION_LIMIT });
      return { courseCode: x.item.courseCode, resultingCount: r.schedules.length, required: x.item.required };
    })
    .sort((a, b) => b.resultingCount - a.resultingCount || a.courseCode.localeCompare(b.courseCode, 'tr'));

  return { blockingPairs, dropSuggestions, unplaceable };
}
