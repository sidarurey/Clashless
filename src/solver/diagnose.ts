import type { Day } from '../data/schema.ts';
import { overlapCount, overlapSlots } from './masks.ts';
import { allowedOptions, solve, type CartItem, type Preferences, type SolveRequest } from './solve.ts';

export interface Diagnosis {
  /** Her seçenek kombinasyonunda çakışan ders çiftleri (en az çakışan kombinasyonun saatleriyle). */
  blockingPairs: { a: string; b: string; slots: { day: Day; hour: number }[] }[];
  /** İsteğe bağlı bir dersi bırakınca kaç program çıktığı; azalan sırada. */
  dropSuggestions: { courseCode: string; resultingCount: number; required: boolean }[];
  /** Tercihler/sabitlemeler yüzünden hiç seçeneği kalmayan dersler. */
  unplaceable: string[];
  /** Yerleşemeyen her ders için engelleyen tercih(ler): "meşgul saatlerin" gibi. */
  unplaceableReasons: Record<string, string[]>;
  /** Bir tercihi gevşetince kaç program çıktığı (öğle arası, meşgul saat, boş gün, en erken saat). */
  prefSuggestions: { label: string; change: Partial<Preferences>; resultingCount: number }[];
  /** G-035, K-020: tek değişiklik yetmezse iki değişiklik (ders bırak + tercih, ya da iki tercih). */
  comboSuggestions?: {
    label: string;
    dropCourse?: string;
    change: Partial<Preferences>;
    resultingCount: number;
  }[];
}

const SUGGESTION_LIMIT = 50;
/** Öneri araması başına üst sınır ve tüm öneriler için ortak bütçe: açıklama paneli hızlı gelsin (M4). */
const SUGGESTION_BUDGET_MS = 300;
const TOTAL_SUGGESTION_BUDGET_MS = 1500;

const PREF_RELAXATIONS: {
  active: (p: Preferences) => boolean;
  change: Partial<Preferences>;
  label: string;
  reason: string;
}[] = [
  {
    active: (p) => Boolean(p.campusBuffer),
    change: { campusBuffer: false },
    label: 'Kampüs geçiş molası şartını kapat',
    reason: 'kampüs geçiş molası şartın',
  },
  {
    active: (p) => Boolean(p.maxConsecutive),
    change: { maxConsecutive: null },
    label: 'Arka arkaya ders sınırını kaldır',
    reason: 'arka arkaya ders sınırın',
  },
  {
    active: (p) => Boolean(p.maxDailyHours),
    change: { maxDailyHours: null },
    label: 'Günlük ders saati sınırını kaldır',
    reason: 'günlük ders saati sınırın',
  },
  {
    active: (p) => p.anyFreeDay === true,
    change: { anyFreeDay: false },
    label: '"En az bir boş gün" tercihini kapat',
    reason: 'en az bir boş gün tercihin',
  },
  {
    active: (p) => p.lunchBreak,
    change: { lunchBreak: false },
    label: 'Öğle arası tercihini kapat',
    reason: 'öğle arası tercihin',
  },
  {
    active: (p) => p.blocked.length > 0,
    change: { blocked: [] },
    label: 'Meşgul saatleri kaldır',
    reason: 'meşgul saatlerin',
  },
  {
    active: (p) => p.freeDays.length > 0,
    change: { freeDays: [] },
    label: 'Boş gün isteğini kaldır',
    reason: 'boş gün isteğin',
  },
  {
    active: (p) => (p.dayHours ?? []).some((d) => d.from !== null || d.to !== null),
    change: { dayHours: [] },
    label: 'Gün gün saat aralıklarını kaldır',
    reason: 'gün gün saat aralıkların',
  },
  {
    active: (p) => p.earliestHour !== null,
    change: { earliestHour: null },
    label: 'En erken saat sınırını kaldır',
    reason: 'en erken saat sınırın',
  },
  {
    active: (p) => p.latestHour !== null,
    change: { latestHour: null },
    label: 'En geç saat sınırını kaldır',
    reason: 'en geç saat sınırın',
  },
];

/** G-035: denenecek en fazla iki-değişiklik sayısı */
const MAX_COMBOS = 24;

export function diagnose(req: SolveRequest): Diagnosis {
  const byCode = new Map(req.courses.map((c) => [c.code, c]));
  const items = req.cart.flatMap((item) => {
    const course = byCode.get(item.courseCode);
    return course ? [{ item, options: allowedOptions(course, item, req.prefs) }] : [];
  });

  const unplaceable = items.filter((x) => x.options.length === 0).map((x) => x.item.courseCode);
  const unplaceableReasons: Record<string, string[]> = {};
  for (const x of items.filter((y) => y.options.length === 0)) {
    const course = byCode.get(x.item.courseCode)!;
    const reasons: string[] = [];
    for (const r of PREF_RELAXATIONS)
      if (r.active(req.prefs) && allowedOptions(course, x.item, { ...req.prefs, ...r.change }).length)
        reasons.push(r.reason);
    const relaxItem = (patch: Partial<CartItem>) =>
      allowedOptions(course, { ...x.item, ...patch }, req.prefs).length > 0;
    if (x.item.pinnedSectionIds?.length && relaxItem({ pinnedSectionIds: [] }))
      reasons.push("sabitlediğin section'lar");
    if (x.item.excludedSectionIds?.length && relaxItem({ excludedSectionIds: [] }))
      reasons.push("hariç tuttuğun section'lar");
    unplaceableReasons[x.item.courseCode] = reasons.length ? reasons : ['tercihlerinin birlikte etkisi'];
  }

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

  const searches = items.length + PREF_RELAXATIONS.filter((r) => r.active(req.prefs)).length;
  const budget = Math.min(SUGGESTION_BUDGET_MS, TOTAL_SUGGESTION_BUDGET_MS / Math.max(1, searches));
  // Tüm dersler (zorunlular dahil) için: bu ders bırakılırsa, kalanların hepsiyle kaç program çıkar?
  // solve isteğe bağlı dersleri zaten bırakmayı denediği için yalnız isteğe bağlılar sonuç vermez.
  const dropSuggestions = items
    .map((x) => {
      const cart = req.cart
        .filter((c) => c.courseCode !== x.item.courseCode)
        .map((c) => ({ ...c, required: true }));
      const r = solve({ ...req, cart, limit: SUGGESTION_LIMIT, timeBudgetMs: budget });
      return { courseCode: x.item.courseCode, resultingCount: r.schedules.length, required: x.item.required };
    })
    .sort((a, b) => b.resultingCount - a.resultingCount || a.courseCode.localeCompare(b.courseCode, 'tr'));

  const prefSuggestions = items.length
    ? PREF_RELAXATIONS.filter((r) => r.active(req.prefs))
        .map((r) => {
          const res = solve({
            ...req,
            prefs: { ...req.prefs, ...r.change },
            limit: SUGGESTION_LIMIT,
            timeBudgetMs: budget,
          });
          return { label: r.label, change: r.change, resultingCount: res.schedules.length };
        })
        .filter((x) => x.resultingCount > 0)
        .sort((a, b) => b.resultingCount - a.resultingCount)
    : [];

  // G-035: tek değişiklik program çıkarmıyorsa iki değişikliği dene (en fazla birkaç arama).
  const comboSuggestions: NonNullable<Diagnosis['comboSuggestions']> = [];
  if (items.length && dropSuggestions.every((d) => d.resultingCount === 0) && prefSuggestions.length === 0) {
    const active = PREF_RELAXATIONS.filter((r) => r.active(req.prefs));
    const tries: { label: string; dropCourse?: string; change: Partial<Preferences> }[] = [];
    for (let i = 0; i < active.length; i++)
      for (let j = i + 1; j < active.length; j++)
        tries.push({
          label: `${active[i]!.label} + ${active[j]!.label.toLocaleLowerCase('tr')}`,
          change: { ...active[i]!.change, ...active[j]!.change },
        });
    for (const x of items)
      for (const r of active)
        tries.push({
          label: `${x.item.courseCode} dersini bırak + ${r.label.toLocaleLowerCase('tr')}`,
          dropCourse: x.item.courseCode,
          change: r.change,
        });
    const pairBudget = Math.min(SUGGESTION_BUDGET_MS, TOTAL_SUGGESTION_BUDGET_MS / Math.max(1, tries.length));
    for (const t of tries.slice(0, MAX_COMBOS)) {
      const cart = t.dropCourse
        ? req.cart.filter((c) => c.courseCode !== t.dropCourse).map((c) => ({ ...c, required: true }))
        : req.cart;
      const res = solve({
        ...req,
        cart,
        prefs: { ...req.prefs, ...t.change },
        limit: SUGGESTION_LIMIT,
        timeBudgetMs: pairBudget,
      });
      if (res.schedules.length) comboSuggestions.push({ ...t, resultingCount: res.schedules.length });
    }
    comboSuggestions.sort(
      (a, b) =>
        Number(Boolean(a.dropCourse)) - Number(Boolean(b.dropCourse)) || b.resultingCount - a.resultingCount,
    );
  }

  return {
    blockingPairs,
    dropSuggestions,
    unplaceable,
    unplaceableReasons,
    prefSuggestions,
    comboSuggestions: comboSuggestions.slice(0, 4),
  };
}
