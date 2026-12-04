import { FIRST_HOUR, type Course, type Day } from '../data/schema.ts';
import { emptyMask, orMask, overlapCount, overlapSlots, type WeekMask } from './masks.ts';
import { buildOptions, type CourseOption } from './options.ts';
import { scoreSchedule } from './score.ts';

export interface CartItem {
  courseCode: string;
  required: boolean;
  allowCrossLab: boolean;
  pinnedSectionIds?: string[];
  excludedSectionIds?: string[];
}

export interface Preferences {
  freeDays: Day[];
  earliestHour: number | null;
  minimizeGaps: boolean;
  maxConflictHours: number;
}

export const DEFAULT_PREFS: Preferences = {
  freeDays: [],
  earliestHour: null,
  minimizeGaps: true,
  maxConflictHours: 0,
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
}

export interface SolveResult {
  schedules: Schedule[];
  /** Sonuç sınırı aşıldı ya da arama bütçesi doldu; daha fazla program olabilir. */
  truncated: boolean;
  elapsedMs: number;
}

const CONFLICT_PENALTY = 10;
const MAX_NODES = 2_000_000;
const TIME_BUDGET_MS = 1500;

export function allowedOptions(course: Course, item: CartItem, prefs: Preferences): CourseOption[] {
  const early = prefs.earliestHour === null ? 0 : (1 << Math.max(0, prefs.earliestHour - FIRST_HOUR)) - 1;
  return buildOptions(course, { allowCrossLab: item.allowCrossLab }).filter((o) => {
    if (item.pinnedSectionIds?.length && !item.pinnedSectionIds.every((id) => o.sectionIds.includes(id)))
      return false;
    if (item.excludedSectionIds?.some((id) => o.sectionIds.includes(id))) return false;
    for (const d of prefs.freeDays) if (o.mask[d]) return false;
    if (early) for (let d = 0; d < 7; d++) if (o.mask[d]! & early) return false;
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

export function solve(req: SolveRequest): SolveResult {
  const started = performance.now();
  const limit = req.limit ?? 200;
  const { prefs } = req;
  const byCode = new Map(req.courses.map((c) => [c.code, c]));
  const items = req.cart
    .filter((it, i, all) => all.findIndex((x) => x.courseCode === it.courseCode) === i)
    .flatMap((item) => {
      const course = byCode.get(item.courseCode);
      return course ? [{ item, options: allowedOptions(course, item, prefs) }] : [];
    });
  const done = (schedules: Schedule[], truncated: boolean): SolveResult => ({
    schedules,
    truncated,
    elapsedMs: performance.now() - started,
  });
  if (items.length === 0) return done([], false);

  let nodes = 0;
  let found = 0;
  let outOfBudget = false;
  let best: Schedule[] = [];

  const search = (subset: typeof items, dropped: string[]) => {
    const order = [...subset].sort((a, b) => a.options.length - b.options.length);
    if (order.some((x) => x.options.length === 0)) return;
    const chosen: CourseOption[] = [];
    const rec = (i: number, mask: WeekMask, conflicts: number) => {
      if (outOfBudget) return;
      if (++nodes > MAX_NODES || (nodes % 4096 === 0 && performance.now() - started > TIME_BUDGET_MS)) {
        outOfBudget = true;
        return;
      }
      if (i === order.length) {
        found++;
        const score = scoreSchedule(mask, prefs) + conflicts * CONFLICT_PENALTY;
        if (best.length < limit || score < best[best.length - 1]!.score) {
          const options = [...chosen];
          best.push({ options, droppedCourses: dropped, conflictSlots: conflictSlotsOf(options), score });
          best.sort((a, b) => a.score - b.score);
          if (best.length > limit) best = best.slice(0, limit);
        }
        return;
      }
      for (const opt of order[i]!.options) {
        const c = conflicts + overlapCount(mask, opt.mask);
        if (c > prefs.maxConflictHours) continue;
        chosen.push(opt);
        rec(i + 1, orMask(mask, opt.mask), c);
        chosen.pop();
      }
    };
    rec(0, emptyMask(), 0);
  };

  const optional = items.filter((x) => !x.item.required);
  for (let k = 0; k <= optional.length && best.length === 0 && !outOfBudget; k++) {
    for (const drop of combinations(optional, k)) {
      const dropSet = new Set(drop);
      const dropped = drop.map((x) => x.item.courseCode).sort((a, b) => a.localeCompare(b, 'tr'));
      search(
        items.filter((x) => !dropSet.has(x)),
        dropped,
      );
      if (outOfBudget) break;
    }
  }
  return done(best, outOfBudget || found > limit);
}
