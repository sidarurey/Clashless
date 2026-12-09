import { FIRST_HOUR, type Course, type Day } from '../data/schema.ts';
import { emptyMask, orMask, overlapCount, overlapSlots, type WeekMask } from './masks.ts';
import { buildOptions, type CourseOption } from './options.ts';
import { dayWeight, scoreSchedule } from './score.ts';
import { campusChanges } from './stats.ts';

export interface CartItem {
  courseCode: string;
  required: boolean;
  allowCrossLab: boolean;
  pinnedSectionIds?: string[];
  excludedSectionIds?: string[];
}

export interface BlockedTime {
  day: Day;
  /** İlk dolu saat bloğu (13 = 13:00) */
  from: number;
  /** Son dolu saat bloğu (15 = 15:00–16:00) */
  to: number;
  /** G-047: isteğe bağlı ad ("İş", "Kulüp") */
  label?: string;
}

export interface Preferences {
  freeDays: Day[];
  earliestHour: number | null;
  /** "18:00'den sonra ders olmasın": bu saatte ve sonra başlayan blok yok; null = sınır yok */
  latestHour: number | null;
  minimizeGaps: boolean;
  maxConflictHours: number;
  /** "Salı 13–15 işteyim": bu saatlere ders konmaz */
  blocked: BlockedTime[];
  /** Ders olan her gün 12:00 ya da 13:00 bloklarından en az biri boş kalsın */
  lunchBreak: boolean;
  /** Kampüse gelinen gün sayısı puanda daha ağır basar */
  fewerDays: boolean;
  /** G-030: hafta içi en az bir gün (hangisi olursa) tamamen boş kalsın */
  anyFreeDay?: boolean;
  /** G-029: bir günde en fazla bu kadar saat ders; null/yok = sınır yok */
  maxDailyHours?: number | null;
  /** K-014: arka arkaya en fazla bu kadar saat ders; null/yok = sınır yok */
  maxConsecutive?: number | null;
  /** K-016: arada mola olmadan kampüs değiştiren program kabul edilmez */
  campusBuffer?: boolean;
  /** K-018: gün bazında en erken/en geç saat (genel sınırla birlikte uygulanır) */
  dayHours?: DayHours[];
  /** K-011: kişisel önem kademeleri; 0 az, 1 normal (varsayılan), 2 çok */
  weights?: { gaps?: Weight; days?: Weight; early?: Weight };
  /** K-046: "mümkünse" tercihler: eleme yerine puana ceza olarak girer */
  soft?: SoftPrefs;
}

export interface SoftPrefs {
  freeDays?: boolean;
  hours?: boolean;
  lunch?: boolean;
  blocked?: boolean;
}

/** K-046: esnek tercih ihlali başına ceza (saat başına; boş gün ders başına gün) */
export const SOFT_PENALTY = 6;

export type Weight = 0 | 1 | 2;

/** Tüm kademeler normal mi (ya da hiç verilmemiş mi)? */
export const isNormalWeights = (w: Preferences['weights']) =>
  (w?.gaps ?? 1) === 1 && (w?.days ?? 1) === 1 && (w?.early ?? 1) === 1;

export interface DayHours {
  day: Day;
  /** Bu saatten önce ders yok */
  from: number | null;
  /** Bu saatten (dahil) sonra ders yok */
  to: number | null;
}

/** Bir gün için yasak saat bitleri (en erken öncesi + en geç ve sonrası). */
export const dayHoursMask = (h: Pick<DayHours, 'from' | 'to'>) =>
  (h.from === null ? 0 : (1 << Math.max(0, h.from - FIRST_HOUR)) - 1) |
  (h.to === null ? 0 : ~((1 << Math.max(0, h.to - FIRST_HOUR)) - 1) & 0x3fff);

export const DEFAULT_PREFS: Preferences = {
  freeDays: [],
  earliestHour: null,
  latestHour: null,
  minimizeGaps: true,
  maxConflictHours: 0,
  blocked: [],
  lunchBreak: false,
  fewerDays: false,
};

/** Hafta içinin (Pzt–Cum) her günü dolu mu? */
const overDaily = (m: WeekMask, max: number) => {
  for (let d = 0; d < 7; d++) {
    let n = 0;
    for (let y = m[d]!; y; y &= y - 1) n++;
    if (n > max) return true;
  }
  return false;
};
/** K-014: bir günde max+1 ardışık dolu saat var mı? */
export const overConsecutive = (m: WeekMask, max: number) => {
  for (let d = 0; d < 7; d++) {
    let y = m[d]!;
    for (let i = 0; i < max && y; i++) y &= y >> 1;
    if (y) return true;
  }
  return false;
};
const WEEKDAYS_ALL_USED = (m: WeekMask) => m[0]! && m[1]! && m[2]! && m[3]! && m[4]!;

/** Öğle arası bitleri: 12:00 ve 13:00 blokları */
export const LUNCH_BITS = (1 << (12 - FIRST_HOUR)) | (1 << (13 - FIRST_HOUR));
export const violatesLunch = (m: WeekMask) => {
  for (let d = 0; d < 7; d++) if ((m[d]! & LUNCH_BITS) === LUNCH_BITS) return true;
  return false;
};

export interface ConflictSlot {
  day: Day;
  hour: number;
  courses: string[];
}

export interface Schedule {
  options: CourseOption[];
  droppedCourses: string[];
  conflictSlots: ConflictSlot[];
  score: number;
}

export interface SolveRequest {
  courses: Course[];
  cart: CartItem[];
  prefs: Preferences;
  limit?: number;
  /** Test ve özel kullanım için süre bütçesi (varsayılan 1500 ms). */
  timeBudgetMs?: number;
}

export interface SolveResult {
  schedules: Schedule[];
  /** Sonuç sınırı aşıldı ya da arama bütçesi doldu; daha fazla program olabilir. */
  truncated: boolean;
  /** Tam sepet aranırken süre doldu ve sonuç bulunamadı: "sığmıyor" denemez. */
  timedOut?: boolean;
  /** Arama süre bütçesi dolmadan bitti (sonuçlar sınır içinde en iyiler). */
  complete?: boolean;
  /** Ziyaret edilen arama düğümü sayısı (makine hızından bağımsız iş ölçüsü). */
  nodes?: number;
  elapsedMs: number;
}

const CONFLICT_PENALTY = 10;
const TIME_BUDGET_MS = 1500;
/** G-033: isteğe bağlı ders bırakma cezası (öncelik sırası başına); tercih puanlarından büyük */
const DROP_PRIORITY = 1000;

export function allowedOptions(course: Course, item: CartItem, prefs: Preferences): CourseOption[] {
  const early = prefs.earliestHour === null ? 0 : (1 << Math.max(0, prefs.earliestHour - FIRST_HOUR)) - 1;
  // latestHour ve sonrası: 9:00–22:00 için 14 bitlik haftada üst bitler.
  const late =
    prefs.latestHour === null ? 0 : ~((1 << Math.max(0, prefs.latestHour - FIRST_HOUR)) - 1) & 0x3fff;
  return buildOptions(course, { allowCrossLab: item.allowCrossLab }).filter((o) => {
    if (item.pinnedSectionIds?.length && !item.pinnedSectionIds.every((id) => o.sectionIds.includes(id)))
      return false;
    if (item.excludedSectionIds?.some((id) => o.sectionIds.includes(id))) return false;
    const soft = prefs.soft ?? {};
    if (!soft.freeDays) for (const d of prefs.freeDays) if (o.mask[d]) return false;
    if (!soft.blocked)
      for (const b of prefs.blocked ?? [])
        for (let h = b.from; h <= b.to; h++) if (o.mask[b.day]! & (1 << (h - FIRST_HOUR))) return false;
    if (!soft.lunch && prefs.lunchBreak && violatesLunch(o.mask)) return false;
    if (!soft.hours) {
      if (early) for (let d = 0; d < 7; d++) if (o.mask[d]! & early) return false;
      if (late) for (let d = 0; d < 7; d++) if (o.mask[d]! & late) return false;
      for (const dh of prefs.dayHours ?? []) if (o.mask[dh.day]! & dayHoursMask(dh)) return false;
    }
    return true;
  });
}

export function conflictSlotsOf(options: CourseOption[]): ConflictSlot[] {
  const map = new Map<string, ConflictSlot>();
  for (let i = 0; i < options.length; i++)
    for (let j = i + 1; j < options.length; j++)
      for (const { day, hour } of overlapSlots(options[i]!.mask, options[j]!.mask)) {
        const key = `${day}-${hour}`;
        const slot = map.get(key) ?? { day, hour, courses: [] };
        for (const c of [options[i]!.courseCode, options[j]!.courseCode])
          if (!slot.courses.includes(c)) slot.courses.push(c);
        map.set(key, slot);
      }
  return [...map.values()]
    .map((s) => ({ ...s, courses: s.courses.sort((a, b) => a.localeCompare(b, 'tr')) }))
    .sort((a, b) => a.day - b.day || a.hour - b.hour);
}

function* combinations<T>(arr: T[], k: number, start = 0, acc: T[] = []): Generator<T[]> {
  if (acc.length === k) {
    yield acc;
    return;
  }
  for (let i = start; i < arr.length; i++) yield* combinations(arr, k, i + 1, [...acc, arr[i]!]);
}

const popDays = (m: WeekMask) => {
  let d = 0;
  for (let i = 0; i < 7; i++) if (m[i]) d++;
  return d;
};

/**
 * Dal-sınır aramalı çözücü:
 * - her adımda en az uyumlu seçeneği kalan ders seçilir (MRV) ve uyumsuz kalan ders olursa dal kesilir,
 * - seçenekler artış maliyetine göre denenir,
 * - sonuç listesi dolunca, alt sınırı (çakışma × 10 + gün × 2; ikisi de dal boyunca azalmaz) en kötü sonuçtan
 *   kötü olmayan dallar budanır,
 * - süre bütçesi ders bırakma seviyelerine paylaştırılır.
 */
export function solve(req: SolveRequest): SolveResult {
  const started = performance.now();
  const globalDeadline = started + (req.timeBudgetMs ?? TIME_BUDGET_MS);
  const limit = Math.max(1, req.limit ?? 200);
  const { prefs } = req;
  const byCode = new Map(req.courses.map((c) => [c.code, c]));
  const items = req.cart
    .filter((it, i, all) => all.findIndex((x) => x.courseCode === it.courseCode) === i)
    .flatMap((item) => {
      const course = byCode.get(item.courseCode);
      return course ? [{ item, options: allowedOptions(course, item, prefs) }] : [];
    });
  let totalNodes = 0;
  const done = (
    schedules: Schedule[],
    truncated: boolean,
    timedOut = false,
    complete = true,
  ): SolveResult => ({
    schedules,
    truncated,
    complete,
    nodes: totalNodes,
    ...(timedOut ? { timedOut: true } : {}),
    elapsedMs: performance.now() - started,
  });
  if (items.length === 0) return done([], false);

  let found = 0;
  let hitDeadline = false;
  let prunedWhileFull = false;
  const best: Schedule[] = [];
  const dw = dayWeight(prefs);
  const worst = () => (best.length >= limit ? best[best.length - 1]!.score : Infinity);
  // G-025: eşit puanda section kimliklerine göre sabit sıra (girdi sırası sonucu değiştirmesin).
  const keys = new WeakMap<Schedule, string>();
  const keyOf = (s: Schedule) => {
    let k = keys.get(s);
    if (k === undefined) {
      k = s.options
        .flatMap((o) => o.sectionIds)
        .sort()
        .join('|');
      keys.set(s, k);
    }
    return k;
  };
  const before = (a: Schedule, b: Schedule) =>
    a.score < b.score || (a.score === b.score && keyOf(a) < keyOf(b));
  const insert = (s: Schedule) => {
    let lo = 0;
    let hi = best.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (!before(s, best[mid]!)) lo = mid + 1;
      else hi = mid;
    }
    best.splice(lo, 0, s);
    if (best.length > limit) best.pop();
  };

  /** true = bu arama kendi süresi dolduğu için yarıda kaldı */
  const search = (subset: typeof items, dropped: string[], deadline: number, dropPenalty = 0): boolean => {
    const n = subset.length;
    if (subset.some((x) => x.options.length === 0)) return false;
    const used = new Array<boolean>(n).fill(false);
    const chosen: CourseOption[] = [];
    let nodes = 0;
    let stop = false;
    // İki geçiş: önce çakışmasız programlar (hızlı, listeyi iyi puanlarla doldurur ve sınırı sıkılaştırır),
    // sonra izin verilen çakışmayla en az 1 saat çakışan programlar (ilk geçişte bulunanlar tekrar eklenmez).
    let allow = 0;
    let minConflicts = 0;

    const rec = (depth: number, mask: WeekMask, conflicts: number) => {
      if (stop) return;
      totalNodes++;
      if ((++nodes & 1023) === 0 && performance.now() > deadline) {
        stop = true;
        hitDeadline = true;
        return;
      }
      const days = popDays(mask);
      if (dropPenalty + conflicts * CONFLICT_PENALTY + days * dw >= worst()) {
        prunedWhileFull = true; // liste dolu ve bu dalda daha fazla (daha kötü olmayan değil) program olabilir
        return;
      }
      if (prefs.anyFreeDay && WEEKDAYS_ALL_USED(mask)) return;
      if (prefs.maxDailyHours && overDaily(mask, prefs.maxDailyHours)) return;
      if (prefs.maxConsecutive && overConsecutive(mask, prefs.maxConsecutive)) return;
      if (depth === n) {
        if (conflicts < minConflicts) return;
        if (prefs.campusBuffer && campusChanges(chosen, req.courses).length) return;
        found++;
        const score = dropPenalty + scoreSchedule(mask, prefs) + conflicts * CONFLICT_PENALTY;
        if (score >= worst()) prunedWhileFull = true;
        if (score < worst()) {
          const options = [...chosen];
          insert({ options, droppedCourses: dropped, conflictSlots: conflictSlotsOf(options), score });
        }
        return;
      }
      // MRV + ileri kontrol
      let pick = -1;
      let lbConflicts = 0;
      let pickOpts: { opt: CourseOption; c: number; m: WeekMask; cost: number }[] = [];
      for (let i = 0; i < n; i++) {
        if (used[i]) continue;
        const compat: typeof pickOpts = [];
        for (const opt of subset[i]!.options) {
          const c = conflicts + overlapCount(mask, opt.mask);
          if (c > allow) continue;
          const m = orMask(mask, opt.mask);
          if (prefs.lunchBreak && violatesLunch(m)) continue;
          compat.push({ opt, c, m, cost: (c - conflicts) * CONFLICT_PENALTY + (popDays(m) - days) * dw });
        }
        if (compat.length === 0) return; // bu ders artık hiçbir yere sığmıyor
        // Alt sınır: bu ders, şu ana kadarki programla en az bu kadar çakışacak (kalan derslerin
        // birbiriyle çakışması ancak ekler; toplam geçerli bir alt sınırdır).
        let minInc = Infinity;
        for (const x of compat) if (x.c - conflicts < minInc) minInc = x.c - conflicts;
        lbConflicts += minInc;
        if (conflicts + lbConflicts > allow) return;
        if (pick === -1 || compat.length < pickOpts.length) {
          pick = i;
          pickOpts = compat;
        }
      }
      // İkinci geçişte yaprakların en az minConflicts çakışması olmalı: alt sınır buna göre sıkılaşır (M2).
      if (
        dropPenalty + Math.max(conflicts + lbConflicts, minConflicts) * CONFLICT_PENALTY + days * dw >=
        worst()
      ) {
        prunedWhileFull = true;
        return;
      }
      pickOpts.sort((a, b) => a.cost - b.cost);
      used[pick] = true;
      for (const { opt, c, m } of pickOpts) {
        chosen.push(opt);
        rec(depth + 1, m, c);
        chosen.pop();
        if (stop) break;
      }
      used[pick] = false;
    };
    rec(0, emptyMask(), 0);
    if (prefs.maxConflictHours > 0 && !stop) {
      allow = prefs.maxConflictHours;
      minConflicts = 1;
      rec(0, emptyMask(), 0);
    }
    return stop;
  };

  const optional = items.filter((x) => !x.item.required);
  let timedOut = false;
  for (let k = 0; k <= optional.length && best.length === 0 && !timedOut; k++) {
    const combos = [...combinations(optional, k)];
    /** Bu seviyede süresi dolan bir arama oldu: sonuç çıkmadıysa daha çok ders bırakmaya geçme (M3). */
    let levelTimedOut = false;
    for (let ci = 0; ci < combos.length; ci++) {
      const now = performance.now();
      if (now >= globalDeadline) {
        hitDeadline = true;
        if (k === 0 && best.length === 0) timedOut = true;
        break;
      }
      const remaining = globalDeadline - now;
      // Tam sepet zamanın en fazla yarısını alır; sonraki seviyelerde süre kombinasyonlara eşit bölünür.
      const share = k === 0 && optional.length > 0 ? remaining / 2 : remaining / (combos.length - ci);
      const drop = combos[ci]!;
      const dropSet = new Set(drop);
      const dropped = drop.map((x) => x.item.courseCode).sort((a, b) => a.localeCompare(b, 'tr'));
      // G-033: sepette üstteki isteğe bağlı ders daha önceliklidir; onu bırakan programlar sonra sıralanır.
      const dropPenalty = drop.reduce(
        (n, x) => n + (optional.length - optional.indexOf(x)) * DROP_PRIORITY,
        0,
      );
      if (
        search(
          items.filter((x) => !dropSet.has(x)),
          dropped,
          now + share,
          dropPenalty,
        )
      )
        levelTimedOut = true;
      // Tam sepet süre dolduğu için bitmediyse ders bırakmaya geçme: "sığmadı" sonucu yanlış olur.
      if (k === 0 && hitDeadline && best.length === 0) {
        timedOut = true;
        break;
      }
    }
    // Ör. "X'i bırak" araması süre yetmediği için bitmediyse "X ve Y'yi bırak" sonucu yanlış olabilir.
    if (best.length === 0 && levelTimedOut) timedOut = true;
  }
  // Herhangi bir aşamada süre dolup hiç program bulunamadıysa "sığmadı" deme (M3).
  if (best.length === 0 && hitDeadline) timedOut = true;
  return done(
    best,
    hitDeadline || found > limit || (best.length >= limit && prunedWhileFull),
    timedOut,
    !hitDeadline,
  );
}
