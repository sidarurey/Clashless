import type { Course } from '../data/schema.ts';
import { overlapCount } from './masks.ts';
import { buildOptions } from './options.ts';

/**
 * G-065: Alttan dersin her section'ı sepetteki başka bir dersin bir section'ıyla çakışıyorsa
 * kayıtta önce o alınmalı: diğer dersin yanlış section'ı alınırsa alttan ders sığmaz.
 * Döner: [alttan ders, çakıştığı dersler] çiftleri.
 */
export function retakeFirst(
  courses: Course[],
  cartCodes: string[],
  retakes: Set<string>,
): { code: string; with: string[] }[] {
  const byCode = new Map(courses.map((c) => [c.code, c]));
  const opts = new Map(
    cartCodes.flatMap((code) => {
      const c = byCode.get(code);
      return c ? [[code, buildOptions(c)] as const] : [];
    }),
  );
  const out: { code: string; with: string[] }[] = [];
  for (const code of cartCodes) {
    const mine = opts.get(code);
    if (!retakes.has(code) || !mine?.length) continue;
    const others = [...opts].filter(([o]) => o !== code);
    const hit = (o: (typeof mine)[number]) =>
      others.filter(([, list]) => list.some((x) => overlapCount(o.mask, x.mask) > 0)).map(([c]) => c);
    if (!mine.every((o) => hit(o).length > 0)) continue;
    out.push({ code, with: [...new Set(mine.flatMap(hit))].sort() });
  }
  return out;
}
