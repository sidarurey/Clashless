// Cihazdaki kaydı alan alan doğrular: bozuk alan atılır (varsayılana döner), sağlam alanlar kalır.
// Elle düzenlenmiş, yarım yazılmış ya da eski sürümden kalma bir kayıt uygulamayı çökertmemeli.
import { z } from 'zod';
import type { Day } from '../data/schema.ts';
import { DEFAULT_PREFS, type CartItem, type Preferences } from '../solver/solve.ts';
import type { SavedPlan } from './store.ts';

const day = z.number().refine((n): n is Day => Number.isInteger(n) && n >= 0 && n <= 6);
const hour = z.number().int().min(0).max(23);

const cartItem = z.object({
  courseCode: z.string().min(1),
  // Eski kayıtlarda olmayabilir: ders atılmaz, varsayılan alınır.
  required: z.unknown().transform((v) => (typeof v === 'boolean' ? v : true)),
  allowCrossLab: z.unknown().transform((v) => v === true),
  pinnedSectionIds: z.array(z.string()).optional(),
  excludedSectionIds: z.array(z.string()).optional(),
});

const prefFields: { [K in keyof Preferences]-?: z.ZodType<Preferences[K], z.ZodTypeDef, unknown> } = {
  freeDays: z.array(day),
  earliestHour: hour.nullable(),
  latestHour: hour.nullable(),
  minimizeGaps: z.boolean(),
  maxConflictHours: z.number().int().min(0),
  blocked: z.array(z.object({ day, from: hour, to: hour, label: z.string().max(20).optional() })),
  lunchBreak: z.boolean(),
  fewerDays: z.boolean(),
  anyFreeDay: z.boolean().optional(),
  maxDailyHours: z.number().int().min(1).max(14).nullable().optional(),
  maxConsecutive: z.number().int().min(1).max(14).nullable().optional(),
  campusBuffer: z.boolean().optional(),
  dayHours: z.array(z.object({ day, from: hour.nullable(), to: hour.nullable() })).optional(),
  soft: z
    .object({
      freeDays: z.boolean().optional(),
      hours: z.boolean().optional(),
      lunch: z.boolean().optional(),
      blocked: z.boolean().optional(),
    })
    .optional(),
  weights: z
    .object({
      gaps: z.union([z.literal(0), z.literal(1), z.literal(2)]).optional(),
      days: z.union([z.literal(0), z.literal(1), z.literal(2)]).optional(),
      early: z.union([z.literal(0), z.literal(1), z.literal(2)]).optional(),
    })
    .optional(),
};

const programChoice = z.object({
  programId: z.string(),
  year: z.number().int().min(1),
  semester: z.enum(['GÜZ', 'BAHAR']),
});

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Dizideki geçerli öğeler; dizi değilse undefined (alan atılır). */
function validItems<S extends z.ZodTypeAny>(value: unknown, schema: S): z.output<S>[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.flatMap((v): z.output<S>[] => {
    const r = schema.safeParse(v);
    return r.success ? [r.data as z.output<S>] : [];
  });
}

/** Tercihler: her alan ayrı doğrulanır; bozuk ya da eksik alan varsayılan değerini alır. */
export function restorePrefs(value: unknown): Preferences {
  const src = isRecord(value) ? value : {};
  const out = { ...DEFAULT_PREFS } as Record<keyof Preferences, unknown>;
  for (const key of Object.keys(prefFields) as (keyof Preferences)[]) {
    const r = prefFields[key].safeParse(src[key]);
    if (r.success && r.data !== undefined) out[key] = r.data;
  }
  return out as Preferences;
}

const savedPlan = z.object({
  name: z.string().min(1),
  termId: z.string(),
  cart: z.array(z.unknown()),
  prefs: z.unknown(),
  savedAt: z.string(),
});

export interface Restored {
  termId?: string;
  cart?: CartItem[];
  prefs?: Preferences;
  savedPlans?: SavedPlan[];
  autoAdded?: string[];
  favorites?: string[];
  ectsLimit?: number | null;
  programChoice?: z.infer<typeof programChoice> | null;
  curriculumText?: string;
  rememberStatus?: boolean;
}

/** Kayıttan yalnız doğrulanan alanları döndürür; kayıtta olmayan alan sonuçta da yoktur. */
export function restorePersisted(persisted: unknown): Restored {
  if (!isRecord(persisted)) return {};
  const p = persisted;
  const out: Restored = {};
  const has = (key: string) => key in p;

  if (typeof p.termId === 'string') out.termId = p.termId;
  const cart = validItems(p.cart, cartItem);
  if (cart) out.cart = cart;
  if (has('prefs')) out.prefs = restorePrefs(p.prefs);
  const plans = validItems(p.savedPlans, savedPlan);
  if (plans)
    out.savedPlans = plans.map((plan) => ({
      ...plan,
      cart: validItems(plan.cart, cartItem) ?? [],
      prefs: restorePrefs(plan.prefs),
    }));
  const autoAdded = validItems(p.autoAdded, z.string());
  if (autoAdded) out.autoAdded = autoAdded;
  const favorites = validItems(p.favorites, z.string());
  if (favorites) out.favorites = favorites;
  if (has('ectsLimit')) {
    const r = z.number().positive().nullable().safeParse(p.ectsLimit);
    out.ectsLimit = r.success ? r.data : null;
  }
  if (has('programChoice')) {
    const r = programChoice.nullable().safeParse(p.programChoice);
    out.programChoice = r.success ? r.data : null;
  }
  if (typeof p.curriculumText === 'string') out.curriculumText = p.curriculumText;
  if (typeof p.rememberStatus === 'boolean') out.rememberStatus = p.rememberStatus;
  return out;
}
