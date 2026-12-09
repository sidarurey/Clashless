import { z } from 'zod';
import type { Day } from '../data/schema.ts';
import {
  DEFAULT_PREFS,
  isNormalWeights,
  type CartItem,
  type Preferences,
  type Weight,
} from '../solver/solve.ts';

export interface SharedState {
  termId: string;
  cart: CartItem[];
  prefs: Preferences;
}

// Kısa anahtarlı paylaşım biçimi (v1). Öğrenci notları/müfredatı ASLA buraya girmez.
const wireSchema = z.object({
  v: z.literal(1),
  t: z.string().min(1),
  c: z.array(
    z.object({
      k: z.string().min(1),
      r: z.boolean().optional(),
      x: z.boolean().optional(),
      p: z.array(z.string()).optional(),
      e: z.array(z.string()).optional(),
    }),
  ),
  f: z.array(z.number().int().min(0).max(6)).optional(),
  h: z.number().int().min(9).max(22).nullable().optional(),
  /** En geç ders saati (sonradan eklendi; eski linklerde yok) */
  n: z.number().int().min(9).max(22).optional(),
  g: z.boolean().optional(),
  m: z.number().int().min(0).max(20).optional(),
  b: z
    .array(
      z
        .tuple([
          z.number().int().min(0).max(6),
          z.number().int().min(9).max(22),
          z.number().int().min(9).max(22),
        ])
        .rest(z.string().max(20)),
    )
    .optional(),
  l: z.boolean().optional(),
  w: z.boolean().optional(),
  y: z.boolean().optional(),
  d: z.number().int().min(1).max(14).optional(),
  k: z.number().int().min(1).max(14).optional(),
  q: z.boolean().optional(),
  s: z.array(z.enum(['freeDays', 'hours', 'lunch', 'blocked'])).optional(),
  o: z
    .tuple([z.number().int().min(0).max(2), z.number().int().min(0).max(2), z.number().int().min(0).max(2)])
    .optional(),
  r: z
    .array(
      z.tuple([
        z.number().int().min(0).max(6),
        z.number().int().min(0).max(23),
        z.number().int().min(0).max(23),
      ]),
    )
    .optional(),
});

const toBase64Url = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const fromBase64Url = (s: string) => {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
};

const softKeys = (soft: Preferences['soft']) =>
  (['freeDays', 'hours', 'lunch', 'blocked'] as const).filter((k) => soft?.[k]);

export function encodeState(s: SharedState): string {
  return toBase64Url(
    JSON.stringify({
      v: 1,
      t: s.termId,
      c: s.cart.map((i) => ({
        k: i.courseCode,
        r: i.required,
        x: i.allowCrossLab || undefined,
        p: i.pinnedSectionIds?.length ? i.pinnedSectionIds : undefined,
        e: i.excludedSectionIds?.length ? i.excludedSectionIds : undefined,
      })),
      f: s.prefs.freeDays.length ? s.prefs.freeDays : undefined,
      h: s.prefs.earliestHour ?? undefined,
      n: s.prefs.latestHour ?? undefined,
      g: s.prefs.minimizeGaps,
      m: s.prefs.maxConflictHours || undefined,
      b: s.prefs.blocked.length
        ? s.prefs.blocked.map((x) => (x.label ? [x.day, x.from, x.to, x.label] : [x.day, x.from, x.to]))
        : undefined,
      l: s.prefs.lunchBreak || undefined,
      w: s.prefs.fewerDays || undefined,
      y: s.prefs.anyFreeDay || undefined,
      d: s.prefs.maxDailyHours ?? undefined,
      k: s.prefs.maxConsecutive ?? undefined,
      q: s.prefs.campusBuffer || undefined,
      s: softKeys(s.prefs.soft).length ? softKeys(s.prefs.soft) : undefined,
      o: isNormalWeights(s.prefs.weights)
        ? undefined
        : [s.prefs.weights?.gaps ?? 1, s.prefs.weights?.days ?? 1, s.prefs.weights?.early ?? 1],
      r: s.prefs.dayHours?.length ? s.prefs.dayHours.map((x) => [x.day, x.from ?? 0, x.to ?? 0]) : undefined,
    }),
  );
}

export function decodeState(
  hash: string,
  knownCodes: Set<string>,
): { state: SharedState; unknownCourses: string[] } | null {
  if (!hash) return null;
  let parsed: z.infer<typeof wireSchema>;
  try {
    const r = wireSchema.safeParse(JSON.parse(fromBase64Url(hash)));
    if (!r.success) return null;
    parsed = r.data;
  } catch {
    return null;
  }
  const unknownCourses: string[] = [];
  const cart: CartItem[] = [];
  for (const i of parsed.c) {
    if (!knownCodes.has(i.k)) {
      unknownCourses.push(i.k);
      continue;
    }
    const item: CartItem = { courseCode: i.k, required: i.r ?? true, allowCrossLab: i.x ?? false };
    if (i.p) item.pinnedSectionIds = i.p;
    if (i.e) item.excludedSectionIds = i.e;
    cart.push(item);
  }
  const prefs: Preferences = {
    freeDays: (parsed.f ?? DEFAULT_PREFS.freeDays) as Preferences['freeDays'],
    earliestHour: parsed.h ?? DEFAULT_PREFS.earliestHour,
    latestHour: parsed.n ?? DEFAULT_PREFS.latestHour,
    minimizeGaps: parsed.g ?? DEFAULT_PREFS.minimizeGaps,
    maxConflictHours: parsed.m ?? DEFAULT_PREFS.maxConflictHours,
    blocked: (parsed.b ?? []).map(([day, from, to, label]) => ({
      day: day as Day,
      from,
      to,
      ...(label ? { label } : {}),
    })),
    lunchBreak: parsed.l ?? false,
    fewerDays: parsed.w ?? false,
    ...(parsed.y ? { anyFreeDay: true } : {}),
    ...(parsed.d ? { maxDailyHours: parsed.d } : {}),
    ...(parsed.k ? { maxConsecutive: parsed.k } : {}),
    ...(parsed.q ? { campusBuffer: true } : {}),
    ...(parsed.s?.length ? { soft: Object.fromEntries(parsed.s.map((k) => [k, true])) } : {}),
    ...(parsed.o
      ? {
          weights: { gaps: parsed.o[0] as Weight, days: parsed.o[1] as Weight, early: parsed.o[2] as Weight },
        }
      : {}),
    ...(parsed.r
      ? {
          dayHours: parsed.r.map(([day, from, to]) => ({
            day: day as Day,
            from: from || null,
            to: to || null,
          })),
        }
      : {}),
  };
  return { state: { termId: parsed.t, cart, prefs }, unknownCourses };
}
