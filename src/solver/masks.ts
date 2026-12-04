import { FIRST_HOUR, type Day, type Session } from '../data/schema.ts';

/** 7 elemanlı dizi; günün bit (saat − 9)'u = o saat dolu. 09:00–22:00 → 14 bit. */
export type WeekMask = Uint16Array;

export const emptyMask = (): WeekMask => new Uint16Array(7);

export function sessionsToMask(sessions: Session[]): WeekMask {
  const m = emptyMask();
  for (const s of sessions) for (const h of s.hours) m[s.day]! |= 1 << (h - FIRST_HOUR);
  return m;
}

export function orMask(a: WeekMask, b: WeekMask): WeekMask {
  const m = emptyMask();
  for (let d = 0; d < 7; d++) m[d] = a[d]! | b[d]!;
  return m;
}

const popcount = (x: number) => {
  let c = 0;
  for (; x; x &= x - 1) c++;
  return c;
};

export function overlapCount(a: WeekMask, b: WeekMask): number {
  let c = 0;
  for (let d = 0; d < 7; d++) c += popcount(a[d]! & b[d]!);
  return c;
}

export function overlapSlots(a: WeekMask, b: WeekMask): { day: Day; hour: number }[] {
  const out: { day: Day; hour: number }[] = [];
  for (let d = 0; d < 7; d++) {
    const x = a[d]! & b[d]!;
    for (let bit = 0; bit < 16; bit++)
      if (x & (1 << bit)) out.push({ day: d as Day, hour: bit + FIRST_HOUR });
  }
  return out;
}
