import type { Course } from '../data/schema.ts';
import { parsePrereq, prereqCodes } from './prereq.ts';
import type { StudentStatus } from './status.ts';

/** Müfredattaki kredi ilerlemesi: geçilen (C ve üstü ya da tekrar alınabilir notla), devam eden ve toplam. */
export function curriculumProgress(status: StudentStatus): {
  passed: number;
  inProgress: number;
  total: number;
} {
  let passed = 0;
  let inProgress = 0;
  let total = 0;
  for (const r of status.rows) {
    total += r.credits;
    const code = r.takenCode ?? (r.isElectiveSlot ? null : r.item);
    const st = code ? status.states.get(code) : undefined;
    if (st === 'passed-locked' || st === 'passed-retakeable') passed += r.credits;
    else if (st === 'in-progress') inProgress += r.credits;
  }
  const round = (x: number) => Math.round(x * 10) / 10;
  return { passed: round(passed), inProgress: round(inProgress), total: round(total) };
}

/** Bu ders geçilince (ön koşulunda geçtiği için) alınabilecek dersler. */
export function unlocks(code: string, courses: Course[]): string[] {
  return courses
    .filter((c) => {
      const expr = c.prereq ?? parsePrereq(c.prereqText ?? c.detail?.prereqText);
      return expr ? prereqCodes(expr).includes(code) : false;
    })
    .map((c) => c.code)
    .sort((a, b) => a.localeCompare(b, 'tr'));
}

/** K-023: bu ders geçilince açılan dersler, iki kademe (sütun sütun). */
export function prereqLevels(code: string, courses: Course[], depth = 2): string[][] {
  const levels: string[][] = [[code]];
  const seen = new Set([code]);
  for (let d = 0; d < depth; d++) {
    const next = [...new Set(levels[d]!.flatMap((c) => unlocks(c, courses)))].filter((c) => !seen.has(c));
    if (next.length === 0) break;
    next.forEach((c) => seen.add(c));
    levels.push(next.sort((a, b) => a.localeCompare(b, 'tr')));
  }
  return levels;
}
